/** Where a preview's pages end: what keeping reading does, with Keep reading as a link for a mouse or anyone who does not pull. */
export function PreviewEnd({ onKeep }: { onKeep: () => void }) {
  return (
    <div className="endbar preview">
      <p>
        Liking it?{' '}
        <button className="more" onClick={onKeep}>
          Keep reading
        </button>{' '}
        to add it to My Series.
      </p>
    </div>
  );
}
