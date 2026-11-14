"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, ChevronsUpDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TCE_MUNICIPALITIES } from "@/features/analytics/pipeline/municipalities";
import { municipalityLabel } from "@/features/landing/municipal-preview/model";
import { testeContent as c } from "./content";
import { MUNICIPAL_PREVIEW_PARAM, MUNICIPAL_PREVIEW_SECTION_ID } from "./municipal-preview";

const municipalities = TCE_MUNICIPALITIES.map((municipality) => ({
  ...municipality,
  label: municipalityLabel(municipality.name),
}));

export function MunicipalitySearch() {
  const router = useRouter();
  const [municipality, setMunicipality] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const selected = municipalities.find((item) => item.code === municipality);
  const labels = c.social.municipality;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) {
      setError(labels.error);
      return;
    }
    setError("");
    // The public preview opens on the landing page; the full analytics stays
    // behind the lead gate via the preview CTA.
    const params = new URLSearchParams({ [MUNICIPAL_PREVIEW_PARAM]: selected.code });
    router.replace(`/?${params.toString()}`, { scroll: false });
    // Same municipality again: the URL does not change, so scroll explicitly.
    document.getElementById(MUNICIPAL_PREVIEW_SECTION_ID)?.scrollIntoView({ block: "start" });
  }

  return <form className="landing-municipality-form" onSubmit={submit} noValidate>
    <div className="landing-municipality-field">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id="landing-municipality" type="button" variant="outline" role="combobox" aria-expanded={open} aria-invalid={Boolean(error)} aria-describedby={error ? "landing-municipality-error" : undefined} className="landing-municipality-trigger h-12 w-full justify-between px-4 font-normal">
            <span className="flex min-w-0 items-center gap-3"><MapPin className="size-4 shrink-0" /><span className="truncate">{selected?.label ?? labels.placeholder}</span></span>
            <ChevronsUpDown className="size-4 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="landing-municipality-popover w-(--anchor-width) max-w-(--available-width) min-w-0 overflow-hidden p-0" align="start">
          <Command className="landing-municipality-command"><CommandInput placeholder={labels.searchPlaceholder} /><CommandList data-native-scroll className="landing-municipality-list max-h-72"><CommandEmpty>{labels.empty}</CommandEmpty><CommandGroup heading={labels.group}>
            {municipalities.map((item) => <CommandItem key={item.code} value={`${item.label} ${item.code}`} onSelect={() => { setMunicipality(item.code); setOpen(false); setError(""); }} className="landing-municipality-option py-2.5">
              <Check className={`size-4 ${municipality === item.code ? "opacity-100" : "opacity-0"}`} /><span className="min-w-0 flex-1 truncate">{item.label}</span><span className="font-mono text-[10px] text-muted-foreground">{item.code}</span>
            </CommandItem>)}
          </CommandGroup></CommandList></Command>
        </PopoverContent>
      </Popover>
      {error && <p id="landing-municipality-error" role="alert" className="landing-municipality-error">{error}</p>}
    </div>
    <Button type="submit" size="lg" variant="default">{labels.submit}<ArrowUpRight className="size-4" /></Button>
  </form>;
}
