import { Globe, Mail, MapPin } from "lucide-react";
import { DEFAULT_COMPANY } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 md:flex-row sm:px-6">
        <div className="flex flex-col items-center gap-1 text-center md:items-start md:text-left">
          <div className="font-semibold text-[#062957]">
            © {new Date().getFullYear()} {DEFAULT_COMPANY.name} ·{" "}
            <span className="font-normal text-slate-500">
              {DEFAULT_COMPANY.tagline}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-500 md:justify-start">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 text-[#1E78E0]" />
              Pune, Maharashtra
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Developed by{" "}
              <a
                href={DEFAULT_COMPANY.website}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#062957] hover:text-[#1E78E0]"
              >
                Rivexta Technologies LLP
              </a>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href={DEFAULT_COMPANY.website}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#1E78E0]"
          >
            <Globe className="h-3.5 w-3.5" />
            {DEFAULT_COMPANY.websiteDisplay}
          </a>
          <a
            href={`mailto:${DEFAULT_COMPANY.email}`}
            className="inline-flex items-center gap-1 hover:text-[#1E78E0]"
          >
            <Mail className="h-3.5 w-3.5" />
            {DEFAULT_COMPANY.email}
          </a>
        </div>
      </div>
    </footer>
  );
}
