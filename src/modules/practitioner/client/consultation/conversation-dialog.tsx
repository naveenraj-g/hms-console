"use client";

import { useState } from "react";
import { MessagesSquareIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { Conversation } from "../../entities/note";

type Loaded = { status: "loading" } | { status: "failed" } | { status: "ready"; conversation: Conversation };

/**
 * Shows the stored conversation of the note, read only: who said what (diarized), and what the microphone heard before
 * speakers were told apart. It is read when the dialog opens, so it always matches what the server has.
 */
export function ConversationDialog({ appointmentId }: { appointmentId: string }) {
  const t = useTranslations("practitioner.consultation.conversation");
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });

  const show = async () => {
    setOpen(true);
    setLoaded({ status: "loading" });
    try {
      const response = await fetch(`/api/practitioner/notes/${encodeURIComponent(appointmentId)}/conversation`, { cache: "no-store" });
      if (!response.ok) throw new Error("conversation");
      setLoaded({ status: "ready", conversation: (await response.json()) as Conversation });
    } catch {
      setLoaded({ status: "failed" });
    }
  };

  return (
    <>
      <Button type="button" variant="outline" onClick={() => void show()}>
        <MessagesSquareIcon aria-hidden="true" />
        {t("button")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85svh] flex-col sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>{t("description")}</DialogDescription>
          </DialogHeader>
          {loaded.status === "loading" ? (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner /> {t("loading")}
            </p>
          ) : loaded.status === "failed" ? (
            <p role="alert" className="text-sm text-destructive">
              {t("failed")}
            </p>
          ) : (
            <Body conversation={loaded.conversation} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Body({ conversation }: { conversation: Conversation }) {
  const t = useTranslations("practitioner.consultation.conversation");
  const raw = conversation.rawText?.trim() ?? "";
  return (
    <Tabs defaultValue="turns" className="min-h-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="turns">{t("tabs.turns")}</TabsTrigger>
          <TabsTrigger value="raw">{t("tabs.raw")}</TabsTrigger>
        </TabsList>
        {conversation.language ? <Badge variant="outline">{t("language", { language: conversation.language })}</Badge> : null}
      </div>
      <TabsContent value="turns" className="min-h-0 overflow-y-auto pe-1 pt-2">
        {conversation.turns.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noTurns")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {conversation.turns.map((turn, index) => (
              <li key={index} className={cn("rounded-lg border p-2.5", turn.speaker.toLowerCase().startsWith("doctor") ? "bg-primary/5" : "bg-card")}>
                <p className="text-xs font-medium text-muted-foreground">{turn.speaker}</p>
                <p className="text-sm break-words whitespace-pre-line">{turn.text}</p>
              </li>
            ))}
          </ul>
        )}
      </TabsContent>
      <TabsContent value="raw" className="min-h-0 overflow-y-auto pe-1 pt-2">
        {raw === "" ? <p className="text-sm text-muted-foreground">{t("noRaw")}</p> : <p className="text-sm break-words whitespace-pre-line">{raw}</p>}
      </TabsContent>
    </Tabs>
  );
}
