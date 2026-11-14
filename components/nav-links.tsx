import type { LinkItemType } from "@/components/sheard";
import { BarChart3Icon, BriefcaseBusinessIcon, Building2Icon, MapPinnedIcon, UsersIcon } from "lucide-react";

export const productLinks: LinkItemType[] = [
	{
		label: "Oportunidades",
		href: "/oportunidades",
		description: "Encontre editais e acompanhe oportunidades públicas",
		icon: <BriefcaseBusinessIcon />,
	},
	{
		label: "Visão geral",
		href: "/analitico",
		description: "Explore indicadores de compras públicas",
		icon: <BarChart3Icon />,
	},
	{
		label: "Municípios",
		href: "/analitico/municipios",
		description: "Consulte dados por município",
		icon: <MapPinnedIcon />,
	},
	{
		label: "Metodologia",
		href: "/",
		description: "Entenda a distribuição das compras no território",
		icon: <Building2Icon />,
	},
];

export const companyLinks: LinkItemType[] = [
	{
		label: "Para empresas",
		href: "#criar-conta",
		description: "Acompanhe oportunidades e dados do mercado público",
		icon: <BriefcaseBusinessIcon />,
	},
	{
		label: "Para gestores públicos",
		href: "#analitico",
		description: "Explore indicadores e recortes territoriais",
		icon: <Building2Icon />,
	},
	{
		label: "Planos e preços",
		href: "/planos",
		icon: <UsersIcon />,
		description: "Conheça os planos e recursos disponíveis",
	},
];

export const companyLinks2: LinkItemType[] = [
	{
		label: "Como funciona",
		href: "#sobre",
		icon: <UsersIcon />,
		description: "Conheça a plataforma e suas fontes de dados",
	},
];
