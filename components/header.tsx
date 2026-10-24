"use client";

import { cn } from "@/lib/utils";
import { useScroll } from "@/hooks/use-scroll";
import { Button } from "@/components/ui/button";
import { DesktopNav } from "@/components/desktop-nav";
import { MobileNav } from "@/components/mobile-nav";
import Link from "next/link";
import Image from "next/image";

export function Header() {
	const scrolled = useScroll(10);

	return (
		<header
			className={cn("sticky top-0 z-50 w-full border-transparent border-b", {
				"border-border bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/50":
					scrolled,
			})}
		>
			<nav aria-label="Navegação principal" className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
				<div className="flex items-center gap-10">
					<Link className="rounded-lg px-2 py-2" href="/#inicio" aria-label="MonitoraME, início">
						<Image
							src="/brand/default-text-dark.svg"
							alt="MonitoraME"
							width={160}
							height={36}
							priority
							className="h-4 w-auto sm:h-6"
						/>
					</Link>
					<DesktopNav />
				</div>
				<div className="hidden items-center gap-2 md:flex">
					<Button size="lg" className="rounded-full bg-[#f7931e] px-5 font-extrabold text-white hover:bg-[#df7908]" asChild><Link href="/login">Entrar</Link></Button>
					<Button size="lg" className="rounded-full bg-landing-blue px-5 font-extrabold text-white hover:bg-(--landing-blue-2)" asChild><Link href="#criar-conta">Criar conta</Link></Button>
				</div>
				<MobileNav />
			</nav>
		</header>
	);
}
