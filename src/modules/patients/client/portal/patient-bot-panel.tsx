"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { MessageSquareIcon, PhoneCallIcon, PhoneOffIcon, SendIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface BotMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
}

export function PatientBotPanel({
  mode,
  variant,
}: {
  mode: "voice" | "chat";
  variant: "intake" | "consultation";
}) {
  const t = useTranslations("patients.portal.bot");
  const [active, setActive] = useState(mode === "chat");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<BotMessage[]>([]);

  const title = variant === "intake" ? t("intakeTitle") : t("consultationTitle");
  const subtitle = variant === "intake" ? t("intakeSubtitle") : t("consultationSubtitle");
  const placeholder = variant === "intake" ? t("intakePlaceholder") : t("consultationPlaceholder");

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    const reply = variant === "intake" ? t("intakeReply") : t("consultationReply");
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "user", text: trimmed },
      { id: `b-${Date.now() + 1}`, sender: "bot", text: reply },
    ]);
    setInput("");
  };

  return (
    <Card className="flex flex-1 flex-col">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{subtitle}</CardDescription>
        </div>
        <Badge variant={active ? "default" : "secondary"} aria-live="polite">
          {active ? t("online") : t("offline")}
        </Badge>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4 pt-6">
        <div
          role="log"
          aria-live="polite"
          aria-label={title}
          className="flex flex-1 flex-col space-y-3 rounded-lg border bg-muted/20 p-4"
        >
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
              {mode === "voice" ? (
                <PhoneCallIcon className="size-8 opacity-40" aria-hidden="true" />
              ) : (
                <MessageSquareIcon className="size-8 opacity-40" aria-hidden="true" />
              )}
              <p className="font-medium text-foreground">{t("emptyTitle")}</p>
              <p className="max-w-md text-xs">{t("emptyHint")}</p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-md rounded-lg px-3 py-2 text-sm ${
                    m.sender === "user" ? "bg-primary text-primary-foreground" : "border bg-background"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))
          )}
        </div>

        {mode === "voice" ? (
          <div className="flex justify-center">
            <Button
              type="button"
              variant={active ? "destructive" : "default"}
              onClick={() => setActive((prev) => !prev)}
            >
              {active ? (
                <>
                  <PhoneOffIcon className="me-1.5 size-4" />
                  {t("endCall")}
                </>
              ) : (
                <>
                  <PhoneCallIcon className="me-1.5 size-4" />
                  {t("startCall")}
                </>
              )}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSend} className="flex flex-wrap items-center gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              aria-label={placeholder}
              disabled={!active}
              className="flex-1"
            />
            <Button type="submit" disabled={!active || !input.trim()}>
              <SendIcon className="me-1.5 size-4" />
              {t("send")}
            </Button>
            <Button type="button" variant="outline" onClick={() => setActive((prev) => !prev)}>
              {active ? t("endChat") : t("resumeChat")}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
