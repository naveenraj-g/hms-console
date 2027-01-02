"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, EraserIcon, MinusIcon, PlusIcon, FileTextIcon, HandIcon, HighlighterIcon, MaximizeIcon, MinimizeIcon, MoveIcon, PenLineIcon, Redo2Icon, Trash2Icon, Undo2Icon, XIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { LETTERHEAD } from "@/modules/shared/entities/clinic";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import type { ChartPatient } from "../../entities/chart";
import { HEADING_KINDS, INKS, LONG_STEP, MAX_HEIGHT, PAGE_HEIGHT, PAGE_KINDS, PAGE_LAYOUTS, PAPERS, PEN_PRESETS, PEN_WIDTH, ZOOM_STEPS, type HandwrittenPrescription, type Letterhead, type PageKind, type PageLayout, type PaperKey, type Stroke, type Tool } from "../../entities/handwriting";
import { renderPageImages } from "./paint";
import { WritingSurface } from "./writing-surface";

interface History {
  past: Stroke[][];
  present: Stroke[];
  future: Stroke[][];
}

type Ask = "discard" | "clear" | null;

/** The browser's own full-screen state (the page is already a full-viewport overlay; this also hides the browser's bars). */
const subscribeFullscreen = (notify: () => void) => {
  document.addEventListener("fullscreenchange", notify);
  return () => document.removeEventListener("fullscreenchange", notify);
};
const noSubscription = () => () => {};

/** True on a screen wide enough for the tool rail to stand on the side (else it lies along the bottom). */
const subscribeWide = (notify: () => void) => {
  const query = window.matchMedia("(min-width: 768px)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/** A thin divider in the tool rail: a line across on a wide screen, a line down on a phone. */
const Divider = () => <span aria-hidden="true" className="h-8 w-px shrink-0 bg-border md:h-px md:w-8" />;

function ToolButton({ active, label, onClick, children, disabled }: { active?: boolean; label: string; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <Button type="button" variant={active ? "default" : "ghost"} size="icon" aria-pressed={active} aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  );
}

/**
 * The full-screen writing page for a handwritten prescription: an A5 sheet of paper, a tool rail on the side
 * where the writing hand does not cover it (along the bottom on a phone), and Undo, Redo and Save at the top.
 *
 * Tools: pen, marker (a see-through highlighter), eraser and Move; ten inks and any colour; any pen width; a pressure-sensitive
 * or a steady line; plain, lined, grid or dotted paper; zoom. Undo and Redo keep the whole history of the page; closing with
 * unsaved writing asks first.
 *
 * Nothing is sent anywhere here: `onSave` gets the strokes and the picture and the caller decides what to do with them.
 */
export function HandwritingPad({
  initial,
  defaultKind,
  patient,
  onSave,
  onClose,
}: {
  /** The page to edit, or null for a new one. */
  initial: HandwrittenPrescription | null;
  /** What a NEW page is for, by where it was opened: a prescription from the Medicines tab, notes from anywhere else. */
  defaultKind: PageKind;
  /** Who the prescription is for: the heading's name, age, sex and mobile are filled in from it. */
  patient: ChartPatient;
  onSave: (page: HandwrittenPrescription) => void;
  onClose: () => void;
}) {
  const t = useTranslations("practitioner.consultation.handwriting");
  const popupRef = useRef<HTMLDivElement>(null);
  const [history, setHistory] = useState<History>({ past: [], present: initial?.strokes ?? [], future: [] });
  // The document's length: more A5 pages, or one page that grows (the writer chooses; see `layout`).
  const [height, setHeight] = useState(initial?.height ?? PAGE_HEIGHT);
  const [layout, setLayout] = useState<PageLayout>(initial?.layout ?? "pages");
  const step = layout === "pages" ? PAGE_HEIGHT : LONG_STEP;
  const [paper, setPaper] = useState<PaperKey>(initial?.paper ?? "plain");
  const [kind, setKind] = useState<PageKind>(initial?.kind ?? defaultKind);
  const [showHeader, setShowHeader] = useState(initial?.letterhead ?? HEADING_KINDS.includes(defaultKind));
  /** A new page takes the heading for a prescription and leaves it off for notes and advice (it can be switched either way). */
  const chooseKind = (next: PageKind) => {
    setKind(next);
    if (!initial) setShowHeader(HEADING_KINDS.includes(next));
  };
  const clock = useDateTime();
  const [today] = useState(() => new Date().toISOString());
  const patientName = patient.name;
  const sex = patient.gender === "unknown" ? "" : humanizeCode(patient.gender);
  const letterhead = useMemo<Letterhead | null>(
    () =>
      showHeader
        ? {
            clinic: LETTERHEAD.name,
            lines: LETTERHEAD.lines,
            labels: { name: t("letterhead.name"), ageSex: t("letterhead.ageSex"), mobile: t("letterhead.mobile"), date: t("letterhead.date") },
            values: { name: patient.name, ageSex: [patient.age === undefined ? "" : String(patient.age), sex].filter(Boolean).join(" / "), mobile: patient.phone ?? "", date: clock.date(today) },
          }
        : null,
    [showHeader, t, patient.name, patient.age, patient.phone, sex, clock, today],
  );
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState<string>(INKS[0].value);
  const [width, setWidth] = useState<number>(PEN_WIDTH.default);
  const [steady, setSteady] = useState(false);
  const [penOnly, setPenOnly] = useState(false);
  const [zoomStep, setZoomStep] = useState(0);
  const [ask, setAsk] = useState<Ask>(null);
  const fullscreen = useSyncExternalStore(subscribeFullscreen, () => document.fullscreenElement !== null, () => false);
  const canFullscreen = useSyncExternalStore(noSubscription, () => document.fullscreenEnabled === true, () => false);
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia("(min-width: 768px)").matches, () => true);

  const { past, present, future } = history;
  const dirty = past.length > 0 || (initial !== null && (paper !== initial.paper || showHeader !== initial.letterhead || kind !== initial.kind || height !== initial.height || layout !== initial.layout));
  const zoom = ZOOM_STEPS[zoomStep];

  // Leaving the page also leaves full screen.
  useEffect(
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen();
    },
    [],
  );

  const commit = (next: Stroke[]) => setHistory((current) => ({ past: [...current.past, current.present], present: next, future: [] }));
  const undo = () =>
    setHistory((current) => (current.past.length === 0 ? current : { past: current.past.slice(0, -1), present: current.past[current.past.length - 1], future: [current.present, ...current.future] }));
  const redo = () =>
    setHistory((current) => (current.future.length === 0 ? current : { past: [...current.past, current.present], present: current.future[0], future: current.future.slice(1) }));

  const requestClose = () => (dirty ? setAsk("discard") : onClose());
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void popupRef.current?.requestFullscreen?.();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (key === "y") {
      event.preventDefault();
      redo();
    }
  };

  const save = () => {
    onSave({ id: initial?.id ?? crypto.randomUUID(), kind, layout, strokes: present, height, paper, letterhead: showHeader, images: renderPageImages(present, paper, height, letterhead, layout), writtenAt: new Date().toISOString() });
  };

  /** A tool that writes also takes the colour or width just picked. */
  const writingTool = tool === "pen" || tool === "marker";
  const popoverSide = wide ? "right" : "top";
  const grow = () => setHeight((current) => Math.min(MAX_HEIGHT, current + step));
  /** The lowest point written: the document cannot be made shorter than this. */
  const lowest = useMemo(() => present.reduce((most, stroke) => stroke.points.reduce((inner, point) => Math.max(inner, point[1]), most), 0), [present]);
  const canGrow = height + step <= MAX_HEIGHT;
  const canShrink = height - step >= PAGE_HEIGHT && lowest <= height - step;
  const chooseLayout = (next: PageLayout) => {
    setLayout(next);
    // Pages are whole A5 sheets: a long page is rounded up to the next full sheet.
    if (next === "pages") setHeight((current) => Math.min(MAX_HEIGHT, Math.ceil(current / PAGE_HEIGHT) * PAGE_HEIGHT));
  };
  /** What this page is for: one button showing it, and the list to change it. */
  const kindMenu = (
    <Popover>
      <PopoverTrigger render={<Button type="button" variant="outline" size="sm" className="ms-2" aria-label={t("kinds.title")} />}>
        {t(`kinds.${kind}`)}
        <ChevronDownIcon aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" sideOffset={6} className="w-52 gap-1 p-2">
        <p className="px-1 pb-1 text-xs text-muted-foreground">{t("kinds.title")}</p>
        {PAGE_KINDS.map((item) => (
          <Button key={item} type="button" size="sm" variant={kind === item ? "default" : "ghost"} aria-pressed={kind === item} className="justify-start" onClick={() => chooseKind(item)}>
            {t(`kinds.${item}`)}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
  const swatchActive = (value: string) => color.toLowerCase() === value.toLowerCase();

  return (
    <Dialog open onOpenChange={(open) => !open && requestClose()}>
      <DialogContent
        ref={popupRef}
        showCloseButton={false}
        onKeyDown={onKeyDown}
        className="inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-muted p-0 ring-0 sm:max-w-none"
      >
        <header className="flex items-center gap-1.5 border-b bg-card px-2 py-1.5">
          <Button type="button" variant="ghost" size="icon" aria-label={t("close")} onClick={requestClose}>
            <XIcon aria-hidden="true" />
          </Button>
          <div className="min-w-0 ps-1">
            <DialogTitle className="truncate text-sm font-semibold">{t("title")}</DialogTitle>
            <DialogDescription className="truncate text-xs text-muted-foreground">{patientName}</DialogDescription>
          </div>
          {kindMenu}
          <div className="ms-auto flex items-center gap-1">
            <Button type="button" variant="ghost" size="icon" aria-label={t("undo")} title={t("undo")} disabled={past.length === 0} onClick={undo}>
              <Undo2Icon aria-hidden="true" />
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label={t("redo")} title={t("redo")} disabled={future.length === 0} onClick={redo}>
              <Redo2Icon aria-hidden="true" />
            </Button>
            {canFullscreen ? (
              <Button type="button" variant="ghost" size="icon" aria-label={fullscreen ? t("exitFullscreen") : t("fullscreen")} title={fullscreen ? t("exitFullscreen") : t("fullscreen")} onClick={toggleFullscreen}>
                {fullscreen ? <MinimizeIcon aria-hidden="true" /> : <MaximizeIcon aria-hidden="true" />}
              </Button>
            ) : null}
            <Button type="button" className="ms-1" disabled={present.length === 0} onClick={save}>
              <CheckIcon aria-hidden="true" />
              {t("save")}
            </Button>
          </div>
        </header>

        {/* The rail comes first in the markup so that, turned upside down on a phone (flex-col-reverse), it sits at the bottom. */}
        <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
          <div role="toolbar" aria-label={t("tools")} className="flex shrink-0 items-center gap-2 overflow-x-auto border-t bg-card px-2 py-1.5 md:w-[4.25rem] md:flex-col md:overflow-y-auto md:overflow-x-visible md:border-e md:border-t-0 md:px-0 md:py-3">
            <ToolButton active={tool === "pen"} label={t("pen")} onClick={() => setTool("pen")}>
              <PenLineIcon aria-hidden="true" />
            </ToolButton>
            <ToolButton active={tool === "marker"} label={t("marker")} onClick={() => setTool("marker")}>
              <HighlighterIcon aria-hidden="true" />
            </ToolButton>
            <ToolButton active={tool === "eraser"} label={t("eraser")} onClick={() => setTool("eraser")}>
              <EraserIcon aria-hidden="true" />
            </ToolButton>
            <ToolButton active={tool === "move"} label={t("move")} onClick={() => setTool("move")}>
              <MoveIcon aria-hidden="true" />
            </ToolButton>
            <Divider />

            {/* Colour: ten inks and any colour. */}
            <Popover>
              <PopoverTrigger render={<Button type="button" variant="ghost" size="icon" aria-label={t("colour")} title={t("colour")} />}>
                <span className="size-6 rounded-full border border-black/15" style={{ backgroundColor: color }} />
              </PopoverTrigger>
              <PopoverContent side={popoverSide} align="center" sideOffset={10} className="w-64">
                <p className="text-sm font-medium">{t("colour")}</p>
                <div className="grid grid-cols-5 gap-2">
                  {INKS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={swatchActive(item.value)}
                      aria-label={t(`ink.${item.key}`)}
                      title={t(`ink.${item.key}`)}
                      onClick={() => {
                        setColor(item.value);
                        if (!writingTool) setTool("pen");
                      }}
                      className={cn("size-8 rounded-full border border-black/10 outline-none focus-visible:ring-2 focus-visible:ring-ring", swatchActive(item.value) && "ring-2 ring-primary ring-offset-2 ring-offset-popover")}
                      style={{ backgroundColor: item.value }}
                    />
                  ))}
                </div>
                <label className="flex items-center justify-between gap-2 text-sm">
                  {t("customColour")}
                  <input
                    type="color"
                    value={color}
                    onChange={(event) => {
                      setColor(event.target.value);
                      if (!writingTool) setTool("pen");
                    }}
                    className="h-8 w-12 cursor-pointer rounded border bg-transparent p-0.5"
                  />
                </label>
              </PopoverContent>
            </Popover>

            {/* Width and the feel of the line. */}
            <Popover>
              <PopoverTrigger render={<Button type="button" variant="ghost" size="icon" aria-label={t("width")} title={t("width")} />}>
                <span className="rounded-full bg-foreground" style={{ width: Math.min(22, width * 0.9 + 3), height: Math.min(22, width * 0.9 + 3) }} />
              </PopoverTrigger>
              <PopoverContent side={popoverSide} align="center" sideOffset={10} className="w-64">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{t("width")}</p>
                  <p className="text-xs tabular-nums text-muted-foreground">{width}</p>
                </div>
                <Slider
                  min={PEN_WIDTH.min}
                  max={PEN_WIDTH.max}
                  step={1}
                  value={[width]}
                  aria-label={t("width")}
                  onValueChange={(value) => {
                    setWidth(Array.isArray(value) ? value[0] : value);
                    if (!writingTool) setTool("pen");
                  }}
                />
                <div className="flex gap-1.5">
                  {PEN_PRESETS.map((item) => (
                    <Button key={item.key} type="button" size="sm" variant={width === item.value ? "default" : "outline"} className="flex-1" onClick={() => setWidth(item.value)}>
                      {t(`size.${item.key}`)}
                    </Button>
                  ))}
                </div>
                {/* A sample of the line, in the ink and width chosen (the page is about half this size on a tablet). */}
                <div className="grid h-12 place-items-center rounded-md bg-white" aria-hidden="true">
                  <span className="w-4/5 rounded-full" style={{ backgroundColor: color, height: Math.max(1.5, width * (tool === "marker" ? 1.4 : 0.5)), opacity: tool === "marker" ? 0.4 : 1 }} />
                </div>
                <label className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex flex-col">
                    {t("steady")}
                    <span className="text-xs text-muted-foreground">{t("steadyHint")}</span>
                  </span>
                  <Switch checked={steady} onCheckedChange={setSteady} aria-label={t("steady")} />
                </label>
              </PopoverContent>
            </Popover>

            {/* Paper. */}
            <Popover>
              <PopoverTrigger render={<Button type="button" variant="ghost" size="icon" aria-label={t("paper.title")} title={t("paper.title")} />}>
                <FileTextIcon aria-hidden="true" />
              </PopoverTrigger>
              <PopoverContent side={popoverSide} align="center" sideOffset={10} className="w-64">
                <p className="text-sm font-medium">{t("paper.title")}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PAPERS.map((item) => (
                    <Button key={item} type="button" size="sm" variant={paper === item ? "default" : "outline"} aria-pressed={paper === item} onClick={() => setPaper(item)}>
                      {t(`paper.${item}`)}
                    </Button>
                  ))}
                </div>
                <p className="text-sm font-medium">{t("layout.title")}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PAGE_LAYOUTS.map((item) => (
                    <Button key={item} type="button" size="sm" variant={layout === item ? "default" : "outline"} aria-pressed={layout === item} onClick={() => chooseLayout(item)}>
                      {t(`layout.${item}`)}
                    </Button>
                  ))}
                </div>
                <label className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex flex-col">
                    {t("letterhead.title")}
                    <span className="text-xs text-muted-foreground">{t("letterhead.hint")}</span>
                  </span>
                  <Switch checked={showHeader} onCheckedChange={setShowHeader} aria-label={t("letterhead.title")} />
                </label>
              </PopoverContent>
            </Popover>
            <Divider />

            {/* Zoom: the page scrolls when it is larger than the screen. */}
            <ToolButton label={t("zoomOut")} disabled={zoomStep === 0} onClick={() => setZoomStep(Math.max(0, zoomStep - 1))}>
              <ZoomOutIcon aria-hidden="true" />
            </ToolButton>
            <Button type="button" variant="ghost" size="sm" className="min-w-11 px-1 tabular-nums" aria-label={t("zoomFit")} title={t("zoomFit")} disabled={zoomStep === 0} onClick={() => setZoomStep(0)}>
              {Math.round(zoom * 100)}%
            </Button>
            <ToolButton label={t("zoomIn")} disabled={zoomStep === ZOOM_STEPS.length - 1} onClick={() => setZoomStep(Math.min(ZOOM_STEPS.length - 1, zoomStep + 1))}>
              <ZoomInIcon aria-hidden="true" />
            </ToolButton>
            <Divider />

            <ToolButton active={penOnly} label={t("penOnlyHint")} onClick={() => setPenOnly(!penOnly)}>
              <HandIcon aria-hidden="true" />
            </ToolButton>
            <ToolButton label={t("clear")} disabled={present.length === 0} onClick={() => setAsk("clear")}>
              <Trash2Icon aria-hidden="true" />
            </ToolButton>
          </div>

          <div className="relative min-h-0 min-w-0 flex-1">
            <WritingSurface strokes={present} onChange={commit} height={height} paper={paper} letterhead={letterhead} layout={layout} onNearEnd={layout === "long" && canGrow ? grow : undefined} pageLabel={(number) => t("layout.pageNumber", { number })}
              below={
                <>
                  <Button type="button" variant="outline" size="sm" disabled={!canGrow} onClick={grow}>
                    <PlusIcon aria-hidden="true" />
                    {layout === "pages" ? t("layout.addPage") : t("layout.longer")}
                  </Button>
                  {height > PAGE_HEIGHT ? (
                    <Button type="button" variant="ghost" size="sm" disabled={!canShrink} onClick={() => setHeight((current) => Math.max(PAGE_HEIGHT, current - step))}>
                      <MinusIcon aria-hidden="true" />
                      {layout === "pages" ? t("layout.removePage") : t("layout.shorter")}
                    </Button>
                  ) : null}
                </>
              }
              zoom={zoom} tool={tool} color={color} size={width} steady={steady} penOnly={penOnly} label={t("page")} />
            {ask ? (
              <div className="absolute inset-0 z-10 grid place-items-center bg-background/60 p-4 backdrop-blur-[2px]">
                <div role="alertdialog" aria-labelledby="hw-ask-title" aria-describedby="hw-ask-body" className="flex w-full max-w-sm flex-col gap-3 rounded-xl bg-popover p-4 text-popover-foreground shadow-lg ring-1 ring-foreground/10">
                  <div className="flex flex-col gap-1">
                    <h2 id="hw-ask-title" className="font-semibold">
                      {ask === "discard" ? t("discardTitle") : t("clearTitle")}
                    </h2>
                    <p id="hw-ask-body" className="text-sm text-muted-foreground">
                      {ask === "discard" ? t("discardBody") : t("clearBody")}
                    </p>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" autoFocus onClick={() => setAsk(null)}>
                      {ask === "discard" ? t("keepWriting") : t("cancel")}
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => {
                        if (ask === "discard") onClose();
                        else {
                          commit([]);
                          setAsk(null);
                        }
                      }}
                    >
                      {ask === "discard" ? t("discard") : t("clearConfirm")}
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
