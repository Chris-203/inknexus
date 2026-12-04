/** Where a preview's pages end: what keeping reading does, and a Keep reading button for a mouse or anyone who does not pull. */
export function PreviewEnd({ onKeep }: { onKeep: () => void }) {
  return (
    <div className="endbar preview acts">
      <p>Liking it? Keep reading to add it to My Series.</p>
      <button className="btn" onClick={onKeep}>
        Keep reading
      </button>
    </div>
  );
}
