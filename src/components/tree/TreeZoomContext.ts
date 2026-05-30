import { createContext, useContext } from "react";

export const TreeZoomContext = createContext<((cardEl: HTMLDivElement) => void) | null>(null);

export const useTreeZoom = () => useContext(TreeZoomContext);
