import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { countdown, isUrgent, reportDue, span } from "../data/deadlines";
import { useSession } from "../data/session";
import type { Report } from "../data/types";
import { ago, clock, shortDate } from "../ui/format";
import { Back, Button, Choices, Dialog, Facts, Head, Leaf, Load, Reason, Tag, useAct } from "../ui/parts";
import { A, useSearch } from "../ui/router";
import { Lines } from "./history";

const SHOW = [
  { key: "waiting", name: "Waiting" },
  { key: "closed", name: "Closed" },
] as const;

function DueTag({ report, now }: { report: Report; now: Date }) {
  const due = reportDue(report, now);
  if (!due) return <Tag tone="good">Closed</Tag>;
  return (
    <Tag tone={due.late ? "bad" : "plain"}>
      {due.what} {countdown(due, now)}
    </Tag>
  );
}

export function Reports() {
  const { source } = useSession(),
    show = useSearch().get("show") === "closed" ? "closed" : "waiting",
    list = useQuery({ queryKey: ["records", "reports", show], queryFn: () => source.reports(show) }),
    now = new Date();
  return (
    <>
      <Head
        title="Reports"
        lead="What people told us through the safety centre. The law gives us 48 hours to answer and a month to settle it."
      />
      <Leaf aria-label="Reports">
        <div className="mb-5">
          <Choices name="Which reports" options={[...SHOW]} value={show} />
        </div>
        <Load
          from={list}
          empty={{
            when: (l) => !l.length,
            say: show === "waiting" ? "Nobody is waiting for an answer." : "No report has been closed yet.",
          }}
        >
          {(found) => (
            <ul className="rows">
              {[...found]
                .sort((a, b) => Number(isUrgent(b)) - Number(isUrgent(a)))
                .map((r) => (
                  <li key={r.id} className="grid gap-x-8 gap-y-2 py-5 first:pt-1 md:grid-cols-[minmax(0,1fr)_auto]">
                    <div>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <A href={`/reports/${r.id}`} className="link text-lg font-bold text-teal">
                          {r.kind}
                        </A>
                        {isUrgent(r) && <Tag tone="warn">First</Tag>}
                      </p>
                      <p className="mt-0.5 text-ink-soft">{r.about ?? "No listing named"}</p>
                      <p className="mt-2 line-clamp-2 max-w-3xl">{r.details}</p>
                    </div>
                    <div className="grid content-start justify-items-start gap-1.5 md:justify-items-end">
                      <DueTag report={r} now={now} />
                      <span className="text-[0.9375rem] text-ink-soft">
                        {r.holder ? `With ${r.holder}` : "Nobody has taken it"}
                      </span>
                      <span className="text-[0.9375rem] text-ink-soft">Sent {ago(r.sent, now).toLowerCase()}</span>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </Load>
      </Leaf>
    </>
  );
}

function NextStep({ report: r }: { report: Report }) {
  const { source } = useSession(),
    act = useAct(),
    [closing, setClosing] = useState(false),
    [busy, setBusy] = useState(false),
    now = new Date(),
    due = reportDue(r, now),
    step = async (which: "take" | "answer", done: string) => {
      setBusy(true);
      await act(() => source.handleReport(r.id, which), done);
      setBusy(false);
    };
  if (!due)
    return (
      <>
        <p className="font-semibold">{r.outcome}</p>
        <p className="mt-2 text-ink-soft">
          Closed {r.closed && shortDate(r.closed)}, {r.closed && span(r.sent, r.closed)} after it came in.
        </p>
      </>
    );
  return (
    <>
      <p>
        <b>{due.what}</b> {countdown(due, now)}: {due.late ? "it was due" : "by"} {clock(due.at)} on {shortDate(due.at)}
        .
      </p>
      {isUrgent(r) && (
        <p className="mt-3 border-l-3 border-sunset pl-3">
          If anyone could still be in danger, help them reach 112 before anything else here.
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {!r.holder && (
          <Button look="lime" busy={busy} onClick={() => step("take", "It\u2019s yours. Written in the history.")}>
            I&rsquo;ll take it
          </Button>
        )}
        {r.holder && !r.answered && (
          <Button look="lime" busy={busy} onClick={() => step("answer", "Marked as answered.")}>
            I&rsquo;ve answered them
          </Button>
        )}
        {r.holder && (
          <Button look="paper" onClick={() => setClosing(true)}>
            Close it
          </Button>
        )}
      </div>
      {!r.contact && !r.answered && (
        <p className="mt-4 text-sm text-ink-soft">
          They left no email address, so there is nobody to write to. Take it, look into it, and close it with what you
          found.
        </p>
      )}
      <Dialog open={closing} close={() => setClosing(false)} title="Close this report?">
        <Reason
          label="What happened in the end?"
          action="Close the report"
          cancel={() => setClosing(false)}
          run={async (outcome) => {
            const done = await act(
              () => source.handleReport(r.id, "close", outcome),
              "Closed. Written in the history.",
            );
            if (done) setClosing(false);
            return done;
          }}
        />
      </Dialog>
    </>
  );
}

export function ReportPage({ id }: { id: string }) {
  const { source } = useSession(),
    found = useQuery({ queryKey: ["records", "report", id], queryFn: () => source.report(id) }),
    history = useQuery({ queryKey: ["records", "history", id], queryFn: () => source.history(id) }),
    r = found.data;
  if (r === null)
    return (
      <>
        <Back href="/reports">All reports</Back>
        <Head title="Not here" lead="There is no report at this address." />
      </>
    );
  return (
    <>
      <Back href={r?.status === "closed" ? "/reports?show=closed" : "/reports"}>All reports</Back>
      <Head title={r?.kind ?? "Report"} lead={r?.about} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 gap-6">
          <Leaf title="What they wrote" note="In their words. Nobody on the team can edit it.">
            <Load from={found}>
              {(report) => <blockquote className="max-w-2xl text-lg whitespace-pre-line">{report?.details}</blockquote>}
            </Load>
          </Leaf>
          <Leaf title="What the team did here">
            <Load from={history} empty={{ when: (h) => !h.items.length, say: "Nothing yet. Someone should take it." }}>
              {(h) => <Lines entries={h.items} here />}
            </Load>
          </Leaf>
        </div>
        <div className="grid gap-6 max-lg:order-first">
          <Leaf title={r?.status === "closed" ? "How it ended" : "Next step"}>
            <Load from={found} lines={2}>
              {(report) => report && <NextStep report={report} />}
            </Load>
          </Leaf>
          <Leaf title="Details">
            <Load from={found}>
              {(report) =>
                report && (
                  <Facts
                    items={[
                      ["Number", report.id],
                      ["Sent", `${shortDate(report.sent)}, ${clock(report.sent)}`],
                      ["Answer to", report.contact || "They left no address"],
                      ["Answered", report.answered ? shortDate(report.answered) : "Not yet"],
                      ["With", report.holder ?? "Nobody yet"],
                    ]}
                  />
                )
              }
            </Load>
          </Leaf>
        </div>
      </div>
    </>
  );
}
