export interface NavLink {
  to: string;
  label: string;
  yaw: number;
  pitch: number;
}

export interface Room {
  id: string;
  name: string;
  panorama: string;
  links: NavLink[];
}

export interface Pin {
  id: string;
  roomId: string;
  yaw: number;
  pitch: number;
  title: string;
  description: string;
  imageUrl: string;
}

export interface Coords {
  yaw: number;
  pitch: number;
}
