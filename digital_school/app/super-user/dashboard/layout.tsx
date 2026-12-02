import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "SuperUser Dashboard",
    description: "Multi-institute management and system administration",
};

export default function Layout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
