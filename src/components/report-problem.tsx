"use client";
import { useId, useState } from "react";
import { MessageSquareWarning } from "lucide-react";
import { Form } from "@/components/ui/form";
import { lastErrorCode } from "@/lib/error-report";
import { MAX_CONTACT, MAX_TEXT, STEPS, newReportCode, reportText, sendProblem } from "@/lib/problem-report";

/** A person's own report. Shows the exact text that will be sent, after anything identifying is removed. */
export function ReportProblem() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<string>("");
  const [text, setText] = useState("");
  const [contact, setContact] = useState("");
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const stepError = step ? "" : "Choose the step.";
  const textError = text.trim() ? "" : "Say what happened.";
  const problem = { step: step || "not chosen", text, contact, errorCode };
  async function submit() {
    setTouched(true);
    if (stepError || textError || busy) return;
    setBusy(true); setError("");
    const next = newReportCode();
    try { await sendProblem(problem, next); setCode(next); setText(""); setContact(""); setStep(""); setTouched(false); setOpen(false); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  if (!open) return (
    <div className="grid gap-3">
      {code ? <p className="m-0 text-[15px]" role="status">Thank you. Your report was sent. Its code is <strong className="sb-mono">{code}</strong>: quote it if you contact us about this.</p>
        : <p className="m-0 text-[15px] text-ink-2">Something not working? Tell us without giving up your privacy.</p>}
      <div><button type="button" className="sb-btn sb-btn-secondary" onClick={() => { setErrorCode(lastErrorCode()); setCode(""); setOpen(true); }}><MessageSquareWarning size={16} aria-hidden /> Report a problem</button></div>
    </div>
  );
  return (
    <Form className="grid gap-5" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <div className="sb-field">
        <label className="sb-label" htmlFor={`${id}-step`}>Which step?</label>
        <select id={`${id}-step`} className="sb-input" value={step} onChange={(e) => setStep(e.target.value)} aria-invalid={touched && !!stepError} aria-describedby={`${id}-step-error`}>
          <option value="">Choose one</option>
          {STEPS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <p id={`${id}-step-error`} className="sb-field-error">{touched ? stepError : ""}</p>
      </div>
      <div className="sb-field">
        <label className="sb-label" htmlFor={`${id}-text`}>What happened?</label>
        <textarea id={`${id}-text`} className="sb-input !h-auto py-3" rows={5} maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} aria-invalid={touched && !!textError} aria-describedby={`${id}-text-hint`} />
        <p id={`${id}-text-hint`} className={touched && textError ? "sb-field-error" : "sb-field-hint"}>{touched && textError ? textError : "Leave out addresses, amounts and names. We remove addresses, keys and amounts we recognise before anything is sent."}</p>
      </div>
      <div className="sb-field">
        <label className="sb-label" htmlFor={`${id}-contact`}>How can we reach you? (optional)</label>
        <input id={`${id}-contact`} className="sb-input" maxLength={MAX_CONTACT} value={contact} onChange={(e) => setContact(e.target.value)} aria-describedby={`${id}-contact-hint`} />
        <p id={`${id}-contact-hint`} className="sb-field-hint">An email or username. It is kept with the report, so leave it empty to stay unnamed.</p>
      </div>
      <div className="grid gap-2 text-[14px] text-ink-2">
        <p className="m-0"><strong>This is what we receive:</strong></p>
        <p className="sb-break m-0 rounded-xl border border-line p-4" data-testid="report-preview">{reportText(problem)}</p>
        <p className="m-0">Also sent: the app version, your browser&apos;s name and which page you are on. Not sent: your account, balances, payments or keys. Your IP address isn&apos;t stored, only a code made from it that changes every day and limits repeat reports. Reports are deleted after 30 days.</p>
      </div>
      {error ? <p className="sb-field-error m-0" role="alert">{error}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="sb-btn sb-btn-primary" disabled={busy} aria-busy={busy}>{busy ? "Sending…" : "Send report"}</button>
        <button type="button" className="sb-btn sb-btn-ghost" disabled={busy} onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </Form>
  );
}
