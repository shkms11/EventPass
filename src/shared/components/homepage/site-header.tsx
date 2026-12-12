"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, Ticket, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { setMobileMenuOpen } from "@/stores/ui-slice";
import { useAppDispatch, useAppSelector } from "@/stores/hooks";
import styles from "./homepage.module.css";

export function SiteHeader() {
  const dispatch = useAppDispatch();
  const isMenuOpen = useAppSelector((state) => state.ui.mobileMenuOpen);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);
  const lastScrollY = useRef(0);
  const closeMenu = () => dispatch(setMobileMenuOpen(false));

  useEffect(() => {
    let frameId = 0;

    const updateHeader = () => {
      const currentScrollY = window.scrollY;
      const scrollDistance = currentScrollY - lastScrollY.current;

      if (isMenuOpen) {
        setIsHeaderHidden(false);
      } else if (currentScrollY <= 120) {
        setIsHeaderHidden(false);
      } else if (scrollDistance > 6) {
        setIsHeaderHidden(true);
      } else if (scrollDistance < -6) {
        setIsHeaderHidden(false);
      }

      lastScrollY.current = currentScrollY;
      frameId = 0;
    };

    const handleScroll = () => {
      if (!frameId) {
        frameId = window.requestAnimationFrame(updateHeader);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.cancelAnimationFrame(frameId);
    };
  }, [isMenuOpen]);

  return (
    <header className={`${styles.header} ${isHeaderHidden ? styles.headerHidden : ""}`}>
      <div className={styles.headerInner}>
        <Link aria-label="EventPass home" className={styles.brand} href="/">
          <span className={styles.brandMark}>
            <Ticket aria-hidden="true" size={19} strokeWidth={2.4} />
          </span>
          <span>eventpass</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className={`${styles.navigation} ${isMenuOpen ? styles.navigationOpen : ""}`}
          id="primary-navigation"
        >
          <Link href="/events" onClick={closeMenu}>Explore events</Link>
          <Link href="/#categories" onClick={closeMenu}>Categories</Link>
          <Link href="/organize" onClick={closeMenu}>For organizers</Link>
        </nav>

        <Button
          aria-controls="primary-navigation"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className={styles.menuToggle}
          onClick={() => dispatch(setMobileMenuOpen(!isMenuOpen))}
          size="icon"
          type="button"
          variant="ghost"
        >
          {isMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </Button>

        <div className={styles.headerActions}>
          <Link className={styles.headerSignIn} href="/sign-in" onClick={closeMenu}>
            Sign in
          </Link>
          <Link className={styles.headerCta} href="/organize/create" onClick={closeMenu}>
            Create an event
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}
