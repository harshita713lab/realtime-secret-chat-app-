import React, { useEffect, useRef } from 'react';

export default function DsaNotesCover({ themeMode, onToggleTheme, onOpenStealthGate }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let animId = null;
    let dots = [];

    const initDots = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      dots = Array.from({ length: 44 }, (_, idx) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1 + Math.random() * 2.3,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        alpha: 0.22 + Math.random() * 0.5,
        hueType: idx % 3
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isDark = themeMode === 'dark';

      dots.forEach((d) => {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0) d.x = canvas.width;
        if (d.x > canvas.width) d.x = 0;
        if (d.y < 0) d.y = canvas.height;
        if (d.y > canvas.height) d.y = 0;

        let rgb = isDark ? '196, 181, 253' : '109, 40, 217';
        if (d.hueType === 1) rgb = isDark ? '94, 234, 212' : '13, 148, 136'; // Aqua accent
        if (d.hueType === 2) rgb = isDark ? '249, 168, 212' : '219, 39, 119'; // Blush accent

        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${d.alpha})`;
        ctx.fill();
      });

      animId = requestAnimationFrame(draw);
    };

    initDots();
    draw();
    window.addEventListener('resize', initDots);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', initDots);
    };
  }, [themeMode]);

  return (
    <div className="notebook-view">
      {/* FULL-SCREEN HERO (100vw x 100vh) */}
      <section className="hero-atmosphere">
        <canvas ref={canvasRef} className="hero-canvas" />

        {/* Subtle Astronomical / Algorithmic Geometry Watermark SVG */}
        <svg
          className="hero-watermark-svg"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <circle cx="720" cy="450" r="330" stroke="url(#heroGrad1)" strokeWidth="1" strokeDasharray="6 10" />
          <circle cx="720" cy="450" r="220" stroke="url(#heroGrad1)" strokeWidth="0.8" />
          <path d="M210 180 Q 720 420 1230 180" stroke="url(#heroGrad1)" strokeWidth="0.9" fill="none" />
          <path d="M210 720 Q 720 480 1230 720" stroke="url(#heroGrad1)" strokeWidth="0.9" fill="none" />
          <circle cx="465" cy="312" r="5" fill="#5eead4" />
          <circle cx="975" cy="312" r="5" fill="#f9a8d4" />
          <circle cx="720" cy="450" r="7" fill="#dfae62" />
          <circle cx="465" cy="588" r="5" fill="#93c5fd" />
          <circle cx="975" cy="588" r="5" fill="#d8b4fe" />
          <defs>
            <linearGradient id="heroGrad1" x1="0" y1="0" x2="1440" y2="900" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="35%" stopColor="#a78bfa" />
              <stop offset="70%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#60a5fa" />
            </linearGradient>
          </defs>
        </svg>

        {/* Minimal Top Marginalia Bar */}
        <header className="hero-topbar">
          <div className="hero-brand">
            <span className="hero-brand-star">✦</span>
            <span className="hero-brand-label">Folio IV · Algorithmic Monograph</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="theme-pill-btn"
            title="Switch Light / Dark Tone"
          >
            <span>{themeMode === 'dark' ? '☾' : '☀'}</span>
            <span>{themeMode === 'dark' ? 'Dark Tone' : 'Light Tone'}</span>
          </button>
        </header>

        {/* Centerpiece: Sinitta Swash Drop-Cap + Bladge Vintage Script Animated Heading */}
        <main className="hero-center">
          <p className="hero-entrance hero-eyebrow">
            Asymptotic Geometry &amp; Recursive Structures
          </p>

          <h1 className="hero-entrance hero-delay-1 hero-title">
            <span className="hero-dropcap-lead">A</span>
            <span className="bladge-title-glow">lgorithmic Compendium</span>
          </h1>

          <p className="hero-entrance hero-delay-2 hero-summary">
            Field notes on amortized recurrences, balanced tree invariants, graph traversals, and state-space compression.
          </p>

          {/* Single Subtle Entry Button to Open 2-Step PIN / Chat Workspace */}
          <div className="hero-entrance hero-delay-3 hero-cta-wrap">
            <button
              type="button"
              onClick={onOpenStealthGate}
              className="stealth-entry-btn"
            >
              <span className="stealth-entry-dot" />
              <span>Open Study Margin</span>
              <svg
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
              </svg>
            </button>

            <a href="#dsa-chapters" className="scroll-monograph-link">
              Scroll to Monograph ↓
            </a>
          </div>
        </main>

        {/* Bottom Subtle Complexity Marginalia */}
        <footer className="hero-footer">
          <span>O(1) ⊂ O(log n) ⊂ O(n) ⊂ O(n log n) ⊂ O(2ⁿ)</span>
          <span>REV. 2026 · PRIVATE STUDY EDITION</span>
        </footer>
      </section>

      {/* CARD-FREE COLOR-PARTITIONED DSA TOPICS & CONNECTED TREE CHAIN */}
      <div id="dsa-chapters" className="tree-spine">
        {/* TOPIC 1: ARRAYS, PREFIX INVARIANTS & HASHING */}
        <section className="dsa-band dsa-band-1">
          <div className="dsa-band-grid">
            <div className="dsa-col-text">
              <div className="dsa-branch-tag">
                <span className="branch-dot" style={{ background: '#2dd4bf' }} />
                <span>Branch 01 · Linear Memory &amp; Hashing</span>
              </div>
              <h2 className="dsa-topic-heading">
                Contiguous Prefix &amp; Sliding Window Invariants
              </h2>
              <p className="dsa-topic-body">
                <span className="sinitta-dropcap">W</span>hen subarrays satisfy monotonicity—such as non-negative prefix sums or bounded character frequencies—two pointers advance monotonically across contiguous memory. Instead of recomputing overlapping ranges in quadratic time, incremental state updates preserve an exact window invariant in{' '}
                <code className="inline-code-pill">O(n)</code> amortized steps.
              </p>
              <div className="dsa-marginalia-note">
                <div>invariant: sum(L..R) ≤ K ∧ minimal(L)</div>
                <div>space: O(1) auxiliary · cache-line friendly</div>
              </div>
            </div>

            <div className="dsa-col-visual">
              <svg viewBox="0 0 520 220" fill="none">
                <g fontFamily="JetBrains Mono, monospace" fontSize="14" textAnchor="middle">
                  <rect x="20" y="75" width="64" height="54" rx="8" stroke="currentColor" strokeOpacity="0.25" />
                  <text x="52" y="107" fill="currentColor" opacity="0.55">4</text>

                  <rect x="92" y="70" width="224" height="64" rx="12" fill="url(#winGrad)" fillOpacity="0.18" stroke="#2dd4bf" strokeWidth="2" />
                  <rect x="100" y="78" width="64" height="48" rx="7" stroke="#8b5cf6" strokeOpacity="0.55" />
                  <text x="132" y="107" fill="currentColor" fontWeight="600">2</text>

                  <rect x="172" y="78" width="64" height="48" rx="7" stroke="#8b5cf6" strokeOpacity="0.55" />
                  <text x="204" y="107" fill="currentColor" fontWeight="600">7</text>

                  <rect x="244" y="78" width="64" height="48" rx="7" stroke="#8b5cf6" strokeOpacity="0.55" />
                  <text x="276" y="107" fill="currentColor" fontWeight="600">1</text>

                  <rect x="324" y="75" width="64" height="54" rx="8" stroke="currentColor" strokeOpacity="0.25" />
                  <text x="356" y="107" fill="currentColor" opacity="0.55">9</text>

                  <rect x="396" y="75" width="64" height="54" rx="8" stroke="currentColor" strokeOpacity="0.25" />
                  <text x="428" y="107" fill="currentColor" opacity="0.55">3</text>

                  <path d="M132 32 L132 62" stroke="#f472b6" strokeWidth="2" />
                  <polygon points="132,66 127,57 137,57" fill="#f472b6" />
                  <text x="132" y="22" fill="#f472b6" fontSize="12">L (contract)</text>

                  <path d="M276 176 L276 144" stroke="#2dd4bf" strokeWidth="2" />
                  <polygon points="276,140 271,149 281,149" fill="#2dd4bf" />
                  <text x="276" y="196" fill="#2dd4bf" fontSize="12">R (expand →)</text>
                </g>
                <defs>
                  <linearGradient id="winGrad" x1="92" y1="70" x2="316" y2="134" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#2dd4bf" />
                    <stop offset="50%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#f472b6" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>
        </section>

        {/* TOPIC 2: BALANCED TREES & GRAPH TOPOLOGY (Alternating Row) */}
        <section className="dsa-band dsa-band-2">
          <div className="dsa-band-grid">
            <div className="dsa-col-visual dsa-order-desktop-first">
              <svg viewBox="0 0 500 260" fill="none">
                <path d="M250 46 L145 115" stroke="#5eead4" strokeWidth="2" strokeOpacity="0.7" />
                <path d="M250 46 L355 115" stroke="#f472b6" strokeWidth="2" strokeOpacity="0.7" />
                <path d="M145 115 L90 195" stroke="#8b5cf6" strokeWidth="1.6" strokeOpacity="0.45" />
                <path d="M145 115 L200 195" stroke="#8b5cf6" strokeWidth="1.6" strokeOpacity="0.45" />
                <path d="M355 115 L300 195" stroke="#3b82f6" strokeWidth="1.6" strokeOpacity="0.45" />
                <path d="M355 115 L410 195" stroke="#3b82f6" strokeWidth="1.6" strokeOpacity="0.45" />

                <g fontFamily="JetBrains Mono, monospace" fontSize="13" textAnchor="middle">
                  <circle cx="250" cy="46" r="24" fill="#7c3aed" fillOpacity="0.22" stroke="#5eead4" strokeWidth="2" />
                  <text x="250" y="51" fill="currentColor" fontWeight="700">42</text>

                  <circle cx="145" cy="115" r="21" fill="#2dd4bf" fillOpacity="0.16" stroke="#5eead4" strokeWidth="1.8" />
                  <text x="145" y="120" fill="currentColor">21</text>

                  <circle cx="355" cy="115" r="21" fill="#f472b6" fillOpacity="0.16" stroke="#f9a8d4" strokeWidth="1.8" />
                  <text x="355" y="120" fill="currentColor">68</text>

                  <circle cx="90" cy="195" r="17" stroke="currentColor" strokeOpacity="0.35" />
                  <text x="90" y="200" fill="currentColor" opacity="0.75">11</text>

                  <circle cx="200" cy="195" r="17" stroke="currentColor" strokeOpacity="0.35" />
                  <text x="200" y="200" fill="currentColor" opacity="0.75">34</text>

                  <circle cx="300" cy="195" r="17" stroke="currentColor" strokeOpacity="0.35" />
                  <text x="300" y="200" fill="currentColor" opacity="0.75">55</text>

                  <circle cx="410" cy="195" r="17" stroke="currentColor" strokeOpacity="0.35" />
                  <text x="410" y="200" fill="currentColor" opacity="0.75">89</text>
                </g>
              </svg>
            </div>

            <div className="dsa-col-text dsa-order-desktop-second">
              <div className="dsa-branch-tag">
                <span className="branch-dot" style={{ background: '#f472b6' }} />
                <span>Branch 02 · Hierarchical Rotations &amp; Shortest Paths</span>
              </div>
              <h2 className="dsa-topic-heading">
                Height-Balanced Trees &amp; Dijkstra Relaxations
              </h2>
              <p className="dsa-topic-body">
                <span className="sinitta-dropcap">B</span>alanced search structures enforce logarithmic depth{' '}
                <code className="inline-code-pill">h ≤ 1.44 log₂(n)</code> via single and double pointer rotations. Extending this priority discipline to weighted directed graphs, Dijkstra’s greedy frontier relaxes non-negative edges in{' '}
                <code className="inline-code-pill">O((V + E) log V)</code>.
              </p>
              <div className="dsa-marginalia-note" style={{ borderColor: 'var(--notebook-gold)' }}>
                <div>if dist[u] + w(u, v) &lt; dist[v]: relax(u, v)</div>
                <div>balance_factor(node) ∈ {'{-1, 0, +1}'}</div>
              </div>
            </div>
          </div>
        </section>

        {/* TOPIC 3: DYNAMIC PROGRAMMING & STATE DAG */}
        <section className="dsa-band dsa-band-3">
          <div className="dsa-band-grid">
            <div className="dsa-col-text">
              <div className="dsa-branch-tag">
                <span className="branch-dot" style={{ background: '#38bdf8' }} />
                <span>Branch 03 · Optimal Substructure &amp; DAG Memoization</span>
              </div>
              <h2 className="dsa-topic-heading">
                Topological State Transitions &amp; Space Rolling
              </h2>
              <p className="dsa-topic-body">
                <span className="sinitta-dropcap">O</span>verlapping subproblems form an implicit Directed Acyclic Graph. Ordering states topologically converts exponential recursion into polynomial tabulation—and whenever row{' '}
                <code className="inline-code-pill">i</code> depends solely on row{' '}
                <code className="inline-code-pill">i - 1</code>, a rolling 1D buffer compresses space from{' '}
                <code className="inline-code-pill">O(N·W)</code> down to{' '}
                <code className="inline-code-pill">O(W)</code>.
              </p>
            </div>

            <div className="dsa-col-visual">
              <svg viewBox="0 0 500 210" fill="none">
                <g fontFamily="JetBrains Mono, monospace" fontSize="12" textAnchor="middle">
                  <rect x="30" y="30" width="94" height="42" rx="21" stroke="#5eead4" strokeWidth="1.6" fill="#2dd4bf" fillOpacity="0.12" />
                  <text x="77" y="55" fill="currentColor">dp[i-1][j]</text>

                  <rect x="30" y="130" width="94" height="42" rx="21" stroke="#f472b6" strokeWidth="1.6" fill="#f472b6" fillOpacity="0.12" />
                  <text x="77" y="155" fill="currentColor">dp[i-1][j-w]</text>

                  <rect x="235" y="80" width="104" height="46" rx="23" stroke="#dfae62" strokeWidth="2" fill="#dfae62" fillOpacity="0.15" />
                  <text x="287" y="107" fill="currentColor" fontWeight="600">dp[i][j]</text>

                  <rect x="395" y="80" width="84" height="46" rx="23" stroke="currentColor" strokeOpacity="0.3" />
                  <text x="437" y="107" fill="currentColor" opacity="0.8">Optimal</text>

                  <path d="M124 51 C 175 51, 185 96, 232 98" stroke="#5eead4" strokeWidth="1.8" />
                  <path d="M124 151 C 175 151, 185 110, 232 108" stroke="#f472b6" strokeWidth="1.8" />
                  <path d="M339 103 L390 103" stroke="#dfae62" strokeWidth="1.8" strokeDasharray="4 4" />
                </g>
              </svg>
            </div>
          </div>
        </section>
      </div>

      {/* TOPIC 4: BACKTRACKING & BITMASK PRUNING (Outside .tree-spine so center line ends at Branch 03) */}
      <section className="dsa-band dsa-band-4">
        <div className="dsa-band-4-inner">
          <div className="dsa-branch-tag">
            <span className="branch-dot" style={{ background: '#dfae62' }} />
            <span>Branch 04 · Combinatorial State Pruning</span>
          </div>
          <h2 className="dsa-topic-heading">
            Bitmask Sets &amp; Branch-and-Bound Pruning
          </h2>
          <p className="dsa-topic-body" style={{ maxWidth: '42rem' }}>
            Representing subsets of size <code className="inline-code-pill">N ≤ 20</code> as 32-bit integers reduces set union, intersection, and membership checks to single-cycle CPU bitwise operations (<code className="inline-code-pill">mask | (1 &lt;&lt; k)</code>).
          </p>
          <div style={{ paddingTop: '1rem', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.22em', opacity: 0.6 }}>
            End of Folio IV · Press <kbd className="kbd-pill">Esc</kbd> anytime inside workspace to return here
          </div>
        </div>
      </section>
    </div>
  );
}
