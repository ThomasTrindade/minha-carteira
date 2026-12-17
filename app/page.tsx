import { redirect } from "next/navigation";

// redirect() interrompe o render. Com Cache Components, isso dispara
// a validação de navegação instantânea nesta rota, então ela fica de fora.
export const instant = false;

export default function Home() {
  redirect("/login");
}
