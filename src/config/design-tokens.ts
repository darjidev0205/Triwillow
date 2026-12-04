export const designTokens = {
  colors: {
    brand: {
      red: "#EA4335", // Creativity
      blue: "#4285F4", // Technology
      green: "#34A853", // Growth
      yellow: "#FBBC05", // Innovation
    },
    dark: {
      bg: "#0B0E14",
      secondary: "#11151D",
      surface: "#171C25",
      border: "rgba(255, 255, 255, 0.12)",
    },
    light: {
      bg: "#F8F9FA",
      surface: "#FFFFFF",
      border: "#E5E7EB",
      text: "#111111",
    },
    text: {
      light: "#FFFFFF",
      dark: "#111111",
      muted: "#A1A1AA",
      mutedDark: "#52525B",
    },
  },
  shapes: {
    diagonalCut:
      "polygon(0 0, calc(100% - var(--cut, 22px)) 0, 100% var(--cut, 22px), 100% 100%, var(--cut, 22px) 100%, 0 calc(100% - var(--cut, 22px)))",
    diagonalRight:
      "polygon(0 0, calc(100% - var(--cut, 28px)) 0, 100% var(--cut, 28px), 100% 100%, 0 100%)",
    trapezoid: "polygon(6% 0%, 100% 0%, 94% 100%, 0% 100%)",
    parallelogram: "polygon(8% 0%, 100% 0%, 92% 100%, 0% 100%)",
    hexagon: "polygon(25% 4%, 75% 4%, 98% 50%, 75% 96%, 25% 96%, 2% 50%)",
    triangle: "polygon(50% 4%, 97% 92%, 3% 92%)",
    diamond: "polygon(50% 2%, 98% 50%, 50% 98%, 2% 50%)",
    asymmetric: "polygon(0 0, 92% 0, 100% 18%, 100% 100%, 10% 100%, 0 84%)",
  },
  motion: {
    easeEditorial: [0.22, 1, 0.36, 1] as const,
    springResponsive: { type: "spring" as const, stiffness: 360, damping: 28 },
    springGentle: { type: "spring" as const, stiffness: 220, damping: 26 },
  },
  pillarShapes: {
    creativity: {
      label: "Creativity",
      color: "#EA4335",
      shape: "triangle" as const,
      subtitle: "Red Triangular Motion & Production",
    },
    technology: {
      label: "Technology",
      color: "#4285F4",
      shape: "diagonalCut" as const,
      subtitle: "Blue Diagonal Engineering Systems",
    },
    growth: {
      label: "Growth",
      color: "#34A853",
      shape: "hexagon" as const,
      subtitle: "Green Hexagonal Scale Telemetry",
    },
    innovation: {
      label: "Innovation",
      color: "#FBBC05",
      shape: "asymmetric" as const,
      subtitle: "Yellow Asymmetric Intelligent Workflows",
    },
  },
} as const;

export type ShapeVariant =
  | "diagonalCut"
  | "diagonalRight"
  | "trapezoid"
  | "parallelogram"
  | "hexagon"
  | "triangle"
  | "diamond"
  | "asymmetric";
