export type Campus = "south" | "north" | "central";
export type Category =
  | "academic" | "administrative" | "student" | "residential"
  | "library" | "sports" | "health" | "worship" | "transport" | "entrance" | "landmark";

export interface CampusLocation {
  id: string;
  name: string;
  campus: Campus;
  category: Category;
  lat: number;
  lng: number;
  description: string;
  services?: string[];
  openingHours?: string;
  contact?: string;
  image?: string;
  verified: boolean; // false = approximate placeholder, pending official verification
  published: boolean;
  nearby?: string[];
  updatedAt: string;
}

export interface Correction {
  id: string; locationId?: string; name: string; email: string; message: string; status: "open" | "resolved"; createdAt: string;
}

export const CATEGORY_META: Record<Category, { label: string; color: string; icon: string }> = {
  academic: { label: "Academic", color: "#1B4F9C", icon: "GraduationCap" },
  administrative: { label: "Administrative", color: "#0B2C5F", icon: "Building2" },
  library: { label: "Library & Study", color: "#6D28D9", icon: "BookOpen" },
  student: { label: "Student Facilities", color: "#2E7D4F", icon: "Users" },
  residential: { label: "Residential", color: "#B45309", icon: "BedDouble" },
  sports: { label: "Sports & Recreation", color: "#0E7490", icon: "Dumbbell" },
  health: { label: "Health", color: "#BE123C", icon: "HeartPulse" },
  worship: { label: "Worship", color: "#7C3AED", icon: "Church" },
  transport: { label: "Transport & Parking", color: "#475569", icon: "Car" },
  entrance: { label: "Entrances & Gates", color: "#166534", icon: "DoorOpen" },
  landmark: { label: "Landmarks", color: "#C9A227", icon: "Landmark" },
};

export const CAMPUS_META: Record<Campus, { label: string; lat: number; lng: number; zoom: number }> = {
  south: { label: "South Campus", lat: 5.3403128, lng: -0.6275667, zoom: 16 },
  north: { label: "North Campus", lat: 5.363087, lng: -0.6321501, zoom: 16 },
  central: { label: "Both Campuses", lat: 5.3517, lng: -0.6299, zoom: 13 },
};
