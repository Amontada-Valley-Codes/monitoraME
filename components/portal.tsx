import { cn } from "@/lib/utils";
import React from "react";
import { createPortal } from "react-dom";

const subscribeToNothing = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function Portal({ className, ...props }: React.ComponentProps<"div">) {
	const mounted = React.useSyncExternalStore(
		subscribeToNothing,
		getClientSnapshot,
		getServerSnapshot
	);

	React.useEffect(() => {
		const scrollY = window.scrollY;
		const originalHtmlOverflow = document.documentElement.style.overflow;
		const originalBodyPosition = document.body.style.position;
		const originalBodyTop = document.body.style.top;
		const originalBodyWidth = document.body.style.width;
		const originalBodyOverflow = document.body.style.overflow;
		const scrollbarWidth =
			window.innerWidth - document.documentElement.clientWidth;
		const originalPaddingRight = document.body.style.paddingRight;

		document.documentElement.style.overflow = "hidden";
		document.body.style.position = "fixed";
		document.body.style.top = `-${scrollY}px`;
		document.body.style.width = "100%";
		document.body.style.overflow = "hidden";
		if (scrollbarWidth > 0) {
			document.body.style.paddingRight = `${scrollbarWidth}px`;
		}

		return () => {
			document.documentElement.style.overflow = originalHtmlOverflow;
			document.body.style.position = originalBodyPosition;
			document.body.style.top = originalBodyTop;
			document.body.style.width = originalBodyWidth;
			document.body.style.overflow = originalBodyOverflow;
			document.body.style.paddingRight = originalPaddingRight;
			window.scrollTo(0, scrollY);
		};
	}, []);

	if (!mounted) {
		return null;
	}

	return createPortal(
		<div
			className={cn("fixed inset-0 isolate z-40 flex flex-col", className)}
			{...props}
		/>,
		document.body
	);
}

function PortalBackdrop({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			className={cn(
				"data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 -z-1 bg-background/95 backdrop-blur-sm duration-500 data-[state=closed]:animate-out data-[state=open]:animate-in supports-backdrop-filter:bg-background/60",
				className
			)}
			{...props}
		/>
	);
}

export { Portal, PortalBackdrop };
