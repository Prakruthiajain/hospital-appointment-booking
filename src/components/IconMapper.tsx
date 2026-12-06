import React from 'react';
import {
  Activity,
  Ambulance,
  Baby,
  BedDouble,
  Bone,
  Brain,
  Building2,
  Cpu,
  Droplets,
  Ear,
  Eye,
  FlaskConical,
  HeartHandshake,
  HeartPulse,
  Microscope,
  Pill,
  ScanLine,
  Scissors,
  ShieldCheck,
  ShieldPlus,
  Siren,
  Sparkles,
  Stethoscope,
  TestTube2,
  Wind,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Activity,
  Ambulance,
  Baby,
  BedDouble,
  Bone,
  Brain,
  Building2,
  Cpu,
  Droplets,
  Ear,
  Eye,
  FlaskConical,
  HeartHandshake,
  HeartPulse,
  Microscope,
  Pill,
  ScanLine,
  Scissors,
  ShieldCheck,
  ShieldPlus,
  Siren,
  Sparkles,
  Stethoscope,
  TestTube2,
  Wind,
};

export const IconMapper: React.FC<{
  name: string;
  className?: string;
}> = ({ name, className = 'w-5 h-5' }) => {
  const Icon = ICON_MAP[name] || Stethoscope;
  return <Icon className={className} aria-hidden="true" />;
};
