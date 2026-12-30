"use client";

import { useCallback, useEffect, useState } from "react";
import { api, messageOf } from "@/lib/api";

type Class = { id: number; name: string; join_code: string };
type Report = { id: number; nickname: string; text: string };
type Dashboard = {
  name: string;
  join_code: string;
  average: number | null;
  students: {
    nickname: string; email: string; level: string | null; answers: number;
    average: number | null; streak: number; last_active: string | null; inactive: boolean;
  }[];
  mistakes: { said: string; better: string; students: number }[];
};

export function FacultyHome({ onLeave }: { onLeave: () => void }) {
  const [classes, setClasses] = useState<Class[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setClasses(await api<Class[]>("/classes"));
      setReports(await api<Report[]>("/reports"));
      setError("");
    } catch (problem) {
      setError(messageOf(problem));
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function run(action: () => Promise<void>) {
    try {
      await action();
      await load();
    } catch (problem) {
      setError(messageOf(problem));
    }
  }
  const decide = (id: number, action: "keep" | "remove" | "ban") =>
    run(() => api(`/reports/${id}`, "POST", { action }));

  return (
    <>
      <header>
        <span className="brand">SpeakSpark</span>
        <nav>
          <button aria-current={open === null ? "page" : undefined} onClick={() => setOpen(null)}>Classes</button>
          <button onClick={() => run(async () => { await api("/auth/logout", "POST"); onLeave(); })}>Sign out</button>
        </nav>
      </header>
      <main className="wide">
        {error && <p className="problem" role="alert">{error}</p>}
        {open !== null ? (
          <ClassPage key={open} id={open} />
        ) : (
          <>
            <h1>Your classes</h1>
            {classes.length === 0 && <p>Create a class, then give its code to your students.</p>}
            <ul className="list">
              {classes.map((group) => (
                <li key={group.id}>
                  <div><strong>{group.name}</strong><p>Class code: {group.join_code}</p></div>
                  <button className="plain" onClick={() => setOpen(group.id)}>Open</button>
                </li>
              ))}
            </ul>
            <form className="stack" onSubmit={(event) => {
              event.preventDefault();
              run(async () => { await api("/classes", "POST", { name }); setName(""); });
            }}>
              <label htmlFor="class-name">New class name</label>
              <input id="class-name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
              <button>Create class</button>
            </form>
            <h2>Reported messages</h2>
            {reports.length === 0 && <p className="note">Nothing to review.</p>}
            <ul className="list">
              {reports.map((report) => (
                <li key={report.id}>
                  <div><strong>{report.nickname}</strong><p>{report.text}</p></div>
                  <div className="row">
                    <button className="plain" onClick={() => decide(report.id, "keep")}>Keep</button>
                    <button className="plain" onClick={() => decide(report.id, "remove")}>Remove</button>
                    <button className="plain danger" onClick={() => {
                      if (confirm(`Remove this message and stop ${report.nickname} from using student rooms?`))
                        decide(report.id, "ban");
                    }}>Remove and ban</button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}

function ClassPage({ id }: { id: number }) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [prompt, setPrompt] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    api<Dashboard>(`/classes/${id}/dashboard`).then(setData, (problem) => setMessage(messageOf(problem)));
  }, [id]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    try {
      const { sent } = await api<{ sent: number }>(`/classes/${id}/challenges`, "POST", { prompt });
      setPrompt("");
      setMessage(`Sent to ${sent} ${sent === 1 ? "student" : "students"}.`);
    } catch (problem) {
      setMessage(messageOf(problem));
    }
  }

  if (!data) return <p>{message || "Loading…"}</p>;
  const quiet = data.students.filter((student) => student.inactive).length;
  return (
    <>
      <h1>{data.name}</h1>
      <p>
        {data.average === null ? "No spoken answers in the last 30 days." : `Average score over 30 days: ${data.average}.`}{" "}
        {quiet > 0 && `${quiet} of ${data.students.length} not active this week.`} Class code: {data.join_code}
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr><th>Student</th><th>Level</th><th>Answers</th><th>Average</th><th>Streak</th><th>Last active</th></tr>
          </thead>
          <tbody>
            {data.students.map((student) => (
              <tr key={student.email}>
                <td>{student.nickname}<br /><small>{student.email}</small></td>
                <td>{student.level ?? "Not set"}</td>
                <td>{student.answers}</td>
                <td>{student.average ?? "None"}</td>
                <td>{student.streak}</td>
                <td className={student.inactive ? "late" : undefined}>{student.last_active ?? "Not in 30 days"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.students.length === 0 ? (
        <p className="note">No students yet. They join in Settings with the class code.</p>
      ) : (
        <p><a href={`/api/classes/${id}/report.csv`} download>Download as CSV</a></p>
      )}
      <h2>Common mistakes</h2>
      {data.mistakes.length === 0 && <p className="note">Mistakes made by two or more students appear here.</p>}
      <ul className="fixes">
        {data.mistakes.map((item) => (
          <li key={item.said + item.better}>
            <del>{item.said}</del> <ins>{item.better}</ins> <small>({item.students} students)</small>
          </li>
        ))}
      </ul>
      <h2>Send a challenge</h2>
      <form className="stack" onSubmit={send}>
        <label htmlFor="class-prompt">Question for the whole class</label>
        <textarea id="class-prompt" rows={2} required minLength={10} maxLength={300} value={prompt} onChange={(event) => setPrompt(event.target.value)} />
        <button>Send to class</button>
      </form>
      {message && <p className="notice" role="status">{message}</p>}
    </>
  );
}
