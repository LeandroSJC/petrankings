'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu,
  X,
  PawPrint,
  Building2,
  ShieldCheck,
  Scale,
  Calculator,
  Home,
  BookOpen,
  FileText,
  MessageSquare,
} from 'lucide-react';
import QuickSearch from '@/components/QuickSearch';


export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const mobileNavLinks = [
    { href: '/', label: 'Início (Observatório)', icon: Home },
    { href: '/catalogo', label: 'Catálogo de Rações', icon: PawPrint },
    { href: '/#estudos', label: 'Estudos & Guias Técnicos', icon: BookOpen },
    { href: '/comparar', label: 'Comparador de Rações', icon: Scale },
    { href: '/calculadora', label: 'Calculadora de Porção', icon: Calculator },
    { href: '/sobre', label: 'Metodologia & Pilares', icon: FileText },
    { href: '/contato', label: 'Fale Conosco', icon: MessageSquare },
    { href: '/fabricante', label: 'Área do Fabricante', icon: Building2 },
  ];

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/#estudos') return pathname.startsWith('/guias');
    return pathname.startsWith(href);
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleToggle = (e: Event) => {
      const customEvent = e as CustomEvent<{ open?: boolean }>;
      if (customEvent.detail && typeof customEvent.detail.open === 'boolean') {
        setMobileMenuOpen(customEvent.detail.open);
      } else {
        setMobileMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener('toggle-mobile-menu', handleToggle);
    return () => window.removeEventListener('toggle-mobile-menu', handleToggle);
  }, []);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('mobile-menu-state', { detail: { open: mobileMenuOpen } })
    );
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [mobileMenuOpen]);

  return (
    <header
      style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid var(--border-cream)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 12px rgba(13, 38, 29, 0.04)',
      }}
    >
      <div className="container site-header-inner">
        {/* Logotipo Editorial Premium */}
        <Link
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            textDecoration: 'none',
            flexShrink: 0,
          }}
          aria-label="PetRankings - Avaliação Nutricional de Pet Food"
        >
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              backgroundColor: 'var(--brand-forest-700)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(4, 120, 87, 0.22)',
            }}
          >
            <PawPrint size={20} aria-hidden="true" fill="currentColor" strokeWidth={1.5} />
          </div>
          <div>
            <span
              style={{
                fontFamily: 'var(--font-heading)',
                fontSize: '1.35rem',
                fontWeight: 800,
                color: 'var(--brand-forest-900)',
                letterSpacing: '-0.5px',
                display: 'block',
                lineHeight: 1.05,
              }}
            >
              Pet<span style={{ color: 'var(--brand-forest-600)' }}>Rankings</span>
            </span>
            <span className="header-logo-tagline">
              Avaliação Nutricional de Pet Food
            </span>
          </div>
        </Link>

        {/* Espaçador flexível para alinhar o menu à direita com respiro */}
        <div style={{ flex: 1 }} />

        {/* Lado Direito: Busca Instantânea + Navegação Desktop + Gatilho Mobile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <QuickSearch />

          {/* Menu Desktop Visível e Limpo */}
          <nav
            aria-label="Navegação Principal"
            className="desktop-nav"
            style={{
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {[
              { href: '/', label: 'Início' },
              { href: '/catalogo', label: 'Catálogo' },
              { href: '/comparar', label: 'Comparar' },
              { href: '/calculadora', label: 'Calculadora' },
              { href: '/sobre', label: 'Metodologia' },
            ].map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={`desktop-nav-link ${active ? 'active' : ''}`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Botão Hambúrguer para Telas Menores */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            className="mobile-menu-btn"
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: '44px',
              height: '44px',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--brand-forest-900)',
              backgroundColor: 'var(--bg-muted)',
              border: '1px solid var(--border-cream)',
              transition: 'var(--transition-fast)',
              cursor: 'pointer',
            }}
          >
            {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile (Bottom Sheet ergonômico em celulares / Dropdown em tablets) */}
      {mobileMenuOpen && (
        <>
          <div
            className="mobile-drawer-backdrop"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação móvel"
            className="mobile-drawer-sheet"
          >
            <div className="mobile-drawer-grabber" aria-hidden="true" />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '10px',
                borderBottom: '1px solid var(--border-cream)',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '1.02rem',
                  fontWeight: 800,
                  color: 'var(--brand-forest-900)',
                }}
              >
                Navegação e Institucional
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--bg-muted)',
                  border: '1px solid var(--border-cream)',
                  color: 'var(--brand-forest-900)',
                }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label="Links do menu móvel"
              style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
            >
              {mobileNavLinks.map((link) => {
                const active = isActive(link.href);
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    style={{
                      fontSize: '0.94rem',
                      fontWeight: active ? 700 : 600,
                      color: active ? 'var(--brand-forest-700)' : 'var(--text-main)',
                      backgroundColor: active ? 'var(--brand-forest-50)' : '#ffffff',
                      padding: '12px 14px',
                      minHeight: '46px',
                      borderRadius: 'var(--radius-sm)',
                      border: active ? '1px solid var(--brand-forest-200)' : '1px solid var(--border-cream-light)',
                      borderLeft: active ? '4px solid var(--brand-forest-600)' : '4px solid transparent',
                      transition: 'var(--transition-fast)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      textDecoration: 'none',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                      <Icon
                        size={17}
                        color={active ? 'var(--brand-forest-700)' : 'var(--text-muted)'}
                        aria-hidden="true"
                      />
                      <span>{link.label}</span>
                    </span>
                    {active && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          color: 'var(--brand-forest-700)',
                          backgroundColor: 'var(--brand-forest-100)',
                          padding: '3px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        Ativo
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div
              style={{
                padding: '12px 14px',
                backgroundColor: 'var(--bg-subtle)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-cream)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <ShieldCheck size={18} color="var(--brand-forest-700)" style={{ flexShrink: 0 }} aria-hidden="true" />
              <span style={{ fontSize: '0.80rem', color: 'var(--text-body)', lineHeight: 1.4 }}>
                Índice determinístico baseado nas páginas oficiais dos fabricantes e no Manual ABINPET 11ª Edição.
              </span>
            </div>
          </div>
        </>
      )}
    </header>
  );
}
