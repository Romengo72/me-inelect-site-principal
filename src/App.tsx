// src/App.tsx
import { ShoppingBag, Trophy, Mail, MapPin, Phone, ExternalLink } from 'lucide-react';

function App() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* BARRE DE NAVIGATION */}
      <nav className="bg-brand-dark text-white sticky top-0 z-50 shadow-md">
        <div className="container mx-auto px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <a href="/" className="text-2xl font-bold tracking-wider">
            ME INELECT
          </a>
          <div className="flex gap-6 text-sm font-medium">
            <a href="#services" className="hover:text-blue-400 transition-colors">Nos Services</a>
            <a href="#contact" className="hover:text-blue-400 transition-colors">Contact</a>
            <a 
              href="https://shop.me-inelect-online.cm" 
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
            >
              <ShoppingBag size={16} /> Boutique
            </a>
            <a 
              href="https://paris.me-inelect-online.cm" 
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-brand-dark px-4 py-2 rounded-lg transition-colors font-bold"
            >
              <Trophy size={16} /> Paris Sportifs
            </a>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <header className="bg-gradient-to-br from-brand-dark via-slate-800 to-slate-900 text-white py-24 md:py-32 relative overflow-hidden">
        <div className="container mx-auto px-6 relative z-10 text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 leading-tight">
            Bienvenue chez <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-amber-400">ME INELECT</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-300 max-w-3xl mx-auto mb-10">
            Votre partenaire de confiance au Cameroun. Nous réunissons le meilleur du commerce en ligne et des paris sportifs sur une seule plateforme.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <a href="https://shop.me-inelect-online.cm" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold transition-all transform hover:scale-105">
              Découvrir la Boutique
            </a>
            <a href="https://paris.me-inelect-online.cm" className="bg-white text-brand-dark hover:bg-slate-100 px-8 py-3 rounded-lg font-semibold transition-all transform hover:scale-105">
              Lancer un Pari
            </a>
          </div>
        </div>
      </header>

      {/* BANNIÈRE PUBLICITAIRE */}
      <div className="bg-amber-100 border-y border-amber-300 py-3 text-center text-amber-900 text-sm font-medium">
        📢 Espace publicitaire — Vous souhaitez promouvoir votre marque ici ? <a href="#contact" className="underline hover:text-amber-700">Contactez-nous</a>.
      </div>

      {/* NOS SERVICES (CARTES) */}
      <section id="services" className="py-20 bg-slate-50 flex-grow">
        <div className="container mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-12">Découvrez notre Écosystème</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Carte E-commerce */}
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-all border border-slate-100 group">
              <div className="h-48 bg-blue-50 flex items-center justify-center border-b border-blue-100">
                <ShoppingBag size={64} className="text-blue-500 group-hover:scale-110 transition-transform duration-300" />
              </div>
              <div className="p-8">
                <h3 className="text-2xl font-bold mb-3">ME INELECT Shop</h3>
                <p className="text-slate-600 mb-6">
                  Ordinateurs, électroménager, accessoires... Achetez vos produits high-tech au meilleur prix avec livraison rapide.
                </p>
                <a href="https://shop.me-inelect-online.cm" className="flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-800">
                  Visiter la boutique <ExternalLink size={16} />
                </a>
              </div>
            </div>

            {/* Carte Paris */}
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden hover:shadow-2xl transition-all border border-slate-100 group">
              <div className="h-48 bg-amber-50 flex items-center justify-center border-b border-amber-100">
                <Trophy size={64} className="text-amber-500 group-hover:scale-110 transition-transform duration-300" />
              </div>
              <div className="p-8">
                <h3 className="text-2xl font-bold mb-3">Me2/3Legend</h3>
                <p className="text-slate-600 mb-6">
                  Pariez sur vos équipes favorites. Analyse sportive intelligente, cotes compétitives et retraits rapides.
                </p>
                <a href="https://paris.me-inelect-online.cm" className="flex items-center gap-2 text-amber-600 font-semibold hover:text-amber-800">
                  Accéder aux paris <ExternalLink size={16} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PIED DE PAGE / CONTACT */}
      <footer id="contact" className="bg-brand-dark text-slate-400 py-12 border-t-4 border-blue-600">
        <div className="container mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div>
            <h4 className="text-white text-xl font-bold mb-4">ME INELECT</h4>
            <p className="text-sm">Bâtir le futur du numérique et du divertissement au Cameroun.</p>
          </div>

          <div>
            <h4 className="text-white text-lg font-semibold mb-4">Nous Contacter</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-3"><MapPin size={16} /> Douala, Cameroun</li>
              <li className="flex items-center gap-3"><Mail size={16} /> contact@me-inelect-online.cm</li>
              <li className="flex items-center gap-3"><Phone size={16} /> +237 6 XX XX XX XX</li>
            </ul>
          </div>

          <div>
            <h4 className="text-white text-lg font-semibold mb-4">Nos Plateformes</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="https://shop.me-inelect-online.cm" className="hover:text-white transition">Boutique en ligne</a></li>
              <li><a href="https://paris.me-inelect-online.cm" className="hover:text-white transition">Paris Sportifs (Me2/3Legend)</a></li>
            </ul>
          </div>

        </div>
        <div className="container mx-auto px-6 mt-12 pt-6 border-t border-slate-700 text-center text-xs">
          © {new Date().getFullYear()} ME INELECT. Tous droits réservés.
        </div>
      </footer>
    </div>
  );
}

export default App;