import Guarda from "@/components/Guarda";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Guarda papel="oficina">{children}</Guarda>;
}
