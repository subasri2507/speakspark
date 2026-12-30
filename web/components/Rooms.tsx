"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, messageOf } from "@/lib/api";

type Room = { id: string; name: string; about: string };
type RoomMessage = { id: number; nickname: string; text: string; mine: boolean };

export function Rooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [room, setRoom] = useState<Room | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Room[]>("/rooms").then(setRooms, (problem) => setError(messageOf(problem)));
  }, []);

  if (room) return <OpenRoom room={room} onLeave={() => setRoom(null)} />;
  return (
    <>
      <p className="note">Chat by text with students of your college. Only your nickname is shown.</p>
      {error && <p className="problem" role="alert">{error}</p>}
      <ul className="list">
        {rooms.map((item) => (
          <li key={item.id}>
            <div><strong>{item.name}</strong><p>{item.about}</p></div>
            <button className="plain" onClick={() => setRoom(item)}>Enter</button>
          </li>
        ))}
      </ul>
    </>
  );
}

function OpenRoom({ room, onLeave }: { room: Room; onLeave: () => void }) {
  const [messages, setMessages] = useState<RoomMessage[] | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const newest = messages?.at(-1)?.id;

  // The whole list is loaded each time, so hidden and blocked messages disappear too
  const load = useCallback(async () => {
    try {
      setMessages(await api<RoomMessage[]>(`/rooms/${room.id}/messages`));
    } catch (problem) {
      setError(messageOf(problem));
    }
  }, [room.id]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => { if (!document.hidden) void load(); }, 5000);
    return () => clearInterval(timer);
  }, [load]);
  useEffect(() => {
    title.current?.scrollIntoView(); // the room opens below the AI characters
  }, []);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [newest]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await action();
      await load();
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h3 ref={title}>{room.name}</h3>
      <p>{room.about}</p>
      <p className="note">Be kind, write in English, and don’t share phone numbers, links or gossip about real people.</p>
      <div className="chat" ref={box} aria-live="polite">
        {messages?.length === 0 && <p className="note">Nobody has written yet. Say the first line.</p>}
        {messages?.map((message) =>
          message.mine ? (
            <p key={message.id} className="bubble reply">{message.text}</p>
          ) : (
            <div key={message.id} className="said">
              <strong>{message.nickname}</strong>
              <button className="plain" disabled={busy} onClick={() => run(async () => {
                await api(`/room-messages/${message.id}/report`, "POST");
                setNote("Thank you. Your college’s faculty will look at it.");
              })}>
                Report
              </button>
              <button className="plain" disabled={busy} onClick={() => {
                if (confirm(`Block ${message.nickname}? You will not see each other's messages.`))
                  run(() => api(`/room-messages/${message.id}/block`, "POST"));
              }}>
                Block
              </button>
              <p>{message.text}</p>
            </div>
          ),
        )}
      </div>
      {note && <p className="notice" role="status">{note}</p>}
      {error && <p className="problem" role="alert">{error}</p>}
      <form className="stack" onSubmit={(event) => {
        event.preventDefault();
        run(async () => {
          await api(`/rooms/${room.id}/messages`, "POST", { text: draft });
          setDraft("");
        });
      }}>
        <label htmlFor="room-message">Your message</label>
        <textarea id="room-message" rows={2} maxLength={500} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <div className="row">
          <button disabled={busy || !draft.trim()}>Send</button>
          <button type="button" className="plain" onClick={onLeave}>Leave room</button>
        </div>
      </form>
    </>
  );
}
