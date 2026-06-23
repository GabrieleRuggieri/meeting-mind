"use client";

import {
  Brain,
  FileText,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { validateMeetingText } from "@/lib/file-parser";
import type { AnalysisResult } from "@/lib/schemas/analysis-result";
import { useAnalysisStore } from "@/store/analysis-store";

const PLACEHOLDER = `Incolla qui appunti, trascrizione o punti chiave della riunione...

Esempio:
Marco: dobbiamo preparare la demo entro venerdì 27.
Lucia: revisionerò il contratto la prossima settimana.
Deciso: lancio beta il 15 luglio.`;

export function MeetingInputForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { setResult, setError } = useAnalysisStore();

  const handleAnalyze = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const normalized = validateMeetingText(text);

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: normalized }),
      });

      const data = await response.json();

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.error ?? "Analisi fallita.");
      }

      setResult(data as AnalysisResult, normalized);
      router.push("/result");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Errore durante l'analisi."
      );
    } finally {
      setIsLoading(false);
    }
  }, [text, setResult, setError, router]);

  const handleClearFile = useCallback(() => {
    setFileName(null);
    setText("");
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [setError]);

  const handleFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      try {
        setError(null);
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/parse-file", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (response.status === 401) {
          router.push("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.error ?? "Errore lettura file.");
        }

        setText(data.text);
        setFileName(file.name);
      } catch (error) {
        setError(
          error instanceof Error ? error.message : "Errore lettura file."
        );
      } finally {
        event.target.value = "";
      }
    },
    [setError, router]
  );

  const error = useAnalysisStore((state) => state.error);

  return (
    <Card className="w-full max-w-3xl border-primary/10 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Sparkles className="size-5 text-primary" />
          Analizza la tua riunione
        </CardTitle>
        <CardDescription>
          Incolla testo libero, una trascrizione audio o carica PDF, DOCX, TXT.
          Limite gratuito: 10 analisi al giorno.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setFileName(null);
          }}
          placeholder={PLACEHOLDER}
          rows={12}
          disabled={isLoading}
          className="resize-y font-mono text-sm leading-relaxed"
        />

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.pdf,.docx,text/plain,text/markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
          >
            <Upload className="size-4" />
            Carica file
          </Button>

          {fileName && (
            <span className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 text-sm text-muted-foreground">
              <FileText className="size-4 shrink-0" />
              <span className="max-w-[200px] truncate">{fileName}</span>
              <button
                type="button"
                onClick={handleClearFile}
                disabled={isLoading}
                aria-label="Rimuovi file caricato"
                className="rounded-sm p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
              >
                <X className="size-3.5" />
              </button>
            </span>
          )}

          <Button
            type="button"
            onClick={handleAnalyze}
            disabled={isLoading || text.trim().length < 20}
            className="ml-auto"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Analisi in corso…
              </>
            ) : (
              <>
                <Brain className="size-4" />
                Analizza riunione
              </>
            )}
          </Button>
        </div>

        {isLoading && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            Sto analizzando il testo con l&apos;AI, attendi qualche secondo…
          </p>
        )}

        {error && (
          <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
