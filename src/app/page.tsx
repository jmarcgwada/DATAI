import Link from "next/link";

export default function Home() {
  return (
    <>
        <header className="container mx-auto max-w-7xl px-4 py-4 md:py-6 fixed top-0 left-0 right-0 bg-background border-b">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">
                    <Link href="/">Tableau de bord</Link>
                </h1>
                <nav className="flex items-center gap-6">
                    <Link href="/sales" className="text-lg font-medium text-primary hover:underline">
                        Nombre de ventes
                    </Link>
                    <Link href="/revenue" className="text-lg font-medium text-primary hover:underline">
                        Chiffre d'affaires
                    </Link>
                </nav>
            </div>
        </header>
        <div className="pt-24">
          <p>Page d'accueil du tableau de bord.</p>
        </div>
    </>
  );
}
