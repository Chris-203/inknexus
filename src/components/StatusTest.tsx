import { BOX_COLORS, BOX_SIZES, HEADER_STARTS, NO_TEST, SITE_STARTS, setStatusTest, useStatusTest, type StatusTest as Test } from '../lib/statusTest';

const SIZE_NAMES: Record<Test['box'], string> = { off: 'Off', 2: '2px', 8: '8px', 24: '24px', 60: '60px', half: 'Half', full: 'Full screen' };

const COLOR_NAMES: Record<Test['color'], string> = { theme: 'Theme', black: 'Black', white: 'White', red: 'Red' };

/** One setting's choices as chips, the chosen one lit. */
function Picks<T>({ title, options, value, name, onPick }: { title: string; options: readonly T[]; value: T; name: (o: T) => string; onPick: (o: T) => void }) {
  return (
    <>
      <p className="ptitle">{title}</p>
      <div className="picks" role="group" aria-label={title}>
        {options.map((o) => (
          <button key={String(o)} className={`chip${o === value ? ' on' : ''}`} aria-pressed={o === value} onClick={() => onPick(o)}>
            {name(o)}
          </button>
        ))}
      </div>
    </>
  );
}

/**
 * Status bar test in the Settings drawer: a solid box at the top of the screen, and how far below the status bar the
 * headers and the site view start, each shown at once and kept after a relaunch, to find on an iPhone what stops iOS's blur.
 */
export function StatusTest() {
  const t = useStatusTest();
  const statusBar = getComputedStyle(document.body).paddingTop;
  const below = (n: number | null, none: string) => (n === null ? none : `+${n}`);
  return (
    <>
      <h3 className="ghead">Status bar test</h3>
      <div className="group">
        <p className="credit">
          {document.documentElement.classList.contains('standalone') ? 'Home Screen app' : 'Not the Home Screen app'}, status bar {statusBar} tall. Changes show
          at once and stay after a relaunch.
        </p>
        <Picks title="Box" options={BOX_SIZES} value={t.box} name={(o) => SIZE_NAMES[o]} onPick={(box) => setStatusTest({ box })} />
        <Picks
          title="Box starts"
          options={['top', 'below'] as const}
          value={t.from}
          name={(o) => (o === 'top' ? 'Top' : 'Below status bar')}
          onPick={(from) => setStatusTest({ from })}
        />
        <Picks
          title="Box color"
          options={Object.keys(BOX_COLORS) as Test['color'][]}
          value={t.color}
          name={(o) => COLOR_NAMES[o]}
          onPick={(color) => setStatusTest({ color })}
        />
        <Picks
          title="Box layer (Half and Full screen stay behind)"
          options={['behind', 'over'] as const}
          value={t.box === 'half' || t.box === 'full' ? 'behind' : t.layer}
          name={(o) => (o === 'over' ? 'Over' : 'Behind')}
          onPick={(layer) => setStatusTest({ layer })}
        />
        <Picks
          title="Headers start below status bar (pt)"
          options={HEADER_STARTS}
          value={t.header}
          name={(o) => below(o, 'Normal')}
          onPick={(header) => setStatusTest({ header })}
        />
        <Picks
          title="Site view starts below status bar (pt)"
          options={SITE_STARTS}
          value={t.site}
          name={(o) => below(o, 'Under it')}
          onPick={(site) => setStatusTest({ site })}
        />
        <div className="rows">
          <button onClick={() => setStatusTest(NO_TEST)}>Reset the test</button>
        </div>
      </div>
    </>
  );
}
