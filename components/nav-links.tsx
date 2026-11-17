import type { LinkItemType } from "@/components/sheard";
import { BarChart3Icon, BrainCircuitIcon, BriefcaseBusinessIcon, Building2Icon, FileTextIcon, MailIcon, MapPinnedIcon, ShieldCheckIcon, UsersIcon } from "lucide-react";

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
		description: "Saiba como buscamos oportunidades e dados públicos",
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
		label: "Política de privacidade",
		href: "/politica-de-privacidade",
		icon: <ShieldCheckIcon />,
		description: "Saiba como protegemos suas informações",
	},
	{
		label: "Termos de uso",
		href: "/termos-de-uso",
		icon: <FileTextIcon />,
		description: "Saiba como utilizamos e compartilhamos suas informações",
	},
	{
		label: "Metodologia",
		href: "/metodologia",
		icon: <BrainCircuitIcon />,
		description: "Saiba como buscamos oportunidades e dados públicos",
	},
	{
		label: "contato@monitorame.tech",
		href: "mailto:contato@monitorame.tech",
		icon: <MailIcon />,
		description: "Entre em contato com a nossa equipe",
	},
];
