import { clockLabel } from '../../lib/glucose';
import { Pulse } from '../Icons';

export interface LogEntry {
  id: number;
  at: number;
  kind: 'info' | 'source' | 'audio' | 'error';
  text: string;
}

interface SessionLogProps {
  entries: LogEntry[];
}

export default function SessionLog({ entries }: SessionLogProps) {
  return (
    <section className="panel" aria-label="Session log">
      <div className="panel-head">
        <span className="panel-title">
          <Pulse size={15} />
          Session log
        </span>
        <span className="panel-note">Local only</span>
      </div>

      {entries.length === 0 ? (
        <p className="log-empty">Nothing has happened yet.</p>
      ) : (
        <ul className="log-list">
          {entries.map((entry) => (
            <li className="log-item" key={entry.id}>
              <span className="log-time">{clockLabel(entry.at)}</span>
              <span className="log-text" data-kind={entry.kind === 'error' ? 'error' : undefined}>
                {entry.text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
