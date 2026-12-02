import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Update Settings",
    description: "Manage institute settings and appearance",
};

export default function Layout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
