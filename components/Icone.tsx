const caminhos = {
  caminhao: "M3 16V6h11v10M14 9h4l3 4v3h-2M3 16h2m4 0h6 M9 17.500a2 2 0 1 1-4 0a2 2 0 0 1 4 0Z M19 17.500a2 2 0 1 1-4 0a2 2 0 0 1 4 0Z",
  mais: "M12 5v14M5 12h14",
  enviar: "M12 16V4m0 0L7 9m5-5 5 5M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1",
  copiar: "M9 9h10v11H9zM5 15V4h10",
  certo: "m5 13 4 4L19 7",
  relogio: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  ferramenta: "M14.5 6.500a4 4 0 0 0-5.300 5L4 16.700V20h3.300l5.200-5.200a4 4 0 0 0 5-5.300L15 12l-3-3 2.500-2.500Z",
  sair: "M15 12H4m0 0 4-4m-4 4 4 4M10 4h9v16h-9",
  busca: "m21 21-4.300-4.300M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z",
};

// Decorativos: sempre acompanham um texto visível.
export default function Icone({ nome, className = "size-4" }: { nome: keyof typeof caminhos; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={caminhos[nome]} />
    </svg>
  );
}
