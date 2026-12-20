"use client";
import { createContext, useContext } from "react";

export interface UIState {
  openPalette: () => void;
  openNotifications: () => void;
  openShortcuts: () => void;
  openMobileNav: () => void;
}

export const UIContext = createContext<UIState>({
  openPalette: () => {},
  openNotifications: () => {},
  openShortcuts: () => {},
  openMobileNav: () => {},
});

export const useUI = () => useContext(UIContext);
