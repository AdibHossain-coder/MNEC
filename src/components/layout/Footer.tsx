import React from 'react';
import { Link } from 'react-router-dom';
import { Atom, ExternalLink, Mail, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-800 bg-reactor-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Identity */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 ring-1 ring-cyan-400/30">
                <Atom className="h-6 w-6 text-cyan-400" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  MIST Nuclear Engineering Club (MNEC)
                </h2>
                <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                  “Nuclear for Peace”
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-400">
              The official student-led academic and professional society of the Department of
              Nuclear Science and Engineering (NSE) at the Military Institute of Science and
              Technology (MIST), advancing peaceful nuclear science, reactor engineering, and
              scientific outreach.
            </p>
            <div className="mt-4 space-y-1.5 text-xs text-slate-400">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>
                  Department of Nuclear Science &amp; Engineering (NSE), Military Institute of
                  Science and Technology (MIST), Mirpur Cantonment, Dhaka, Bangladesh
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-cyan-400" />
                <a href="mailto:mnec@mist.ac.bd" className="text-slate-200 hover:text-cyan-300">
                  mnec@mist.ac.bd
                </a>
              </p>
            </div>
          </div>

          {/* Column 2: Portal Navigation */}
          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Portal Sections
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/news" className="hover:text-cyan-300">
                  Club News &amp; Notices
                </Link>
              </li>
              <li>
                <Link to="/articles" className="hover:text-cyan-300">
                  Technical Articles &amp; Q&amp;A
                </Link>
              </li>
              <li>
                <Link to="/activities" className="hover:text-cyan-300">
                  Workshops &amp; Competitions
                </Link>
              </li>
              <li>
                <Link to="/resources" className="hover:text-cyan-300">
                  Member Resource Vault
                </Link>
              </li>
              <li>
                <Link to="/panel" className="hover:text-cyan-300">
                  Executive Panel &amp; Leadership
                </Link>
              </li>
              <li>
                <Link to="/alumni" className="hover:text-cyan-300">
                  MNEC Alumni Directory
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Official Institutional Links */}
          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-white">
              Official Links
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <a
                  href="https://mist.ac.bd/department/nuclear_science_and_engineering/home/11"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                >
                  MIST NSE Department
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://mist.ac.bd/page/nuclear-engineering-club"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                >
                  MIST Official Club Directory
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com/mistnuclearclub/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-cyan-300"
                >
                  MNEC Facebook Page
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li className="pt-2">
                <Link
                  to="/auth"
                  className="inline-flex items-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                >
                  Activate Offline Membership ID
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} MIST Nuclear Engineering Club (MNEC). All rights reserved.</p>
          <p className="font-mono">Under Supervision of Dept. of NSE, MIST</p>
        </div>
      </div>
    </footer>
  );
};
