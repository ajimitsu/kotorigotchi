import React from 'react';
import { EggPattern, MusicType, Sex, Stage } from '../types/game';
import { getSpeciesById } from '../utils/evolution';

interface BirdSvgProps {
  stage: Stage;
  speciesId: string | null;
  sex: Sex;
  eggPattern: EggPattern;
  dancingMusic: MusicType | null;
  isWarning: boolean;
  onClick?: () => void;
}

export const BirdSvg: React.FC<BirdSvgProps> = ({
  stage,
  speciesId,
  sex,
  eggPattern,
  dancingMusic,
  isWarning,
  onClick
}) => {
  const baseClass = "w-full h-full max-w-[196px] max-h-[196px] object-contain mx-auto";

  if (stage === 'departed') {
    return (
      <svg viewBox="0 0 200 200" className={`${baseClass} opacity-80`}>
        <path
          d="M70 140 Q100 90 140 70 Q120 110 80 145 Z"
          fill="#e2e8f0"
          stroke="#94a3b8"
          strokeWidth="2"
        />
        <line x1="65" y1="148" x2="135" y2="75" stroke="#94a3b8" strokeWidth="2" />
      </svg>
    );
  }

  if (stage === 'egg') {
    const eggColors: Record<EggPattern, string> = {
      plain: '#fef9c3',
      speckled: '#f5efe6',
      blue: '#dbeafe',
      cream: '#ffedd5'
    };
    return (
      <svg
        viewBox="0 0 200 200"
        className={`${baseClass} cursor-pointer animate-egg-wobble`}
        onClick={onClick}
      >
        <ellipse cx="100" cy="112" rx="44" ry="56" fill={eggColors[eggPattern]} stroke="#cbd5e1" strokeWidth="3" />
        {eggPattern === 'speckled' && (
          <g fill="#a88b73" opacity="0.6">
            <circle cx="84" cy="95" r="4" />
            <circle cx="115" cy="110" r="5" />
            <circle cx="95" cy="135" r="3.5" />
            <circle cx="110" cy="85" r="3" />
          </g>
        )}
        {eggPattern === 'blue' && (
          <path d="M68 115 Q100 100 132 115" stroke="#93c5fd" strokeWidth="4" fill="none" opacity="0.7" />
        )}
        {eggPattern === 'cream' && (
          <circle cx="100" cy="110" r="16" fill="#fed7aa" opacity="0.55" />
        )}
      </svg>
    );
  }

  const danceClass = dancingMusic ? `animate-dance-${dancingMusic}` : '';

  if (stage === 'chick') {
    return (
      <svg
        viewBox="0 0 200 200"
        className={`${baseClass} cursor-pointer ${danceClass}`}
        onClick={onClick}
      >
        <ellipse cx="100" cy="122" rx="38" ry="34" fill="#fde047" />
        <circle cx="100" cy="84" r="28" fill="#fef08a" />
        <ellipse cx="70" cy="120" rx="12" ry="18" fill="#facc15" transform="rotate(20 70 120)" />
        <ellipse cx="130" cy="120" rx="12" ry="18" fill="#facc15" transform="rotate(-20 130 120)" />
        <polygon points="94,88 106,88 100,98" fill="#f97316" />
        <circle cx="88" cy="80" r="4" fill="#1e293b" />
        <circle cx="112" cy="80" r="4" fill="#1e293b" />
        <line x1="90" y1="154" x2="86" y2="168" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
        <line x1="110" y1="154" x2="114" y2="168" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
        {dancingMusic && (
          <g fill="#f43f5e" fontSize="22" fontWeight="bold">
            <text x="36" y="54">♪</text>
            <text x="156" y="48">♫</text>
          </g>
        )}
      </svg>
    );
  }

  const species = getSpeciesById(speciesId);
  const palette = species
    ? sex === 'male'
      ? species.malePalette
      : species.femalePalette
    : { body: '#94a3b8', belly: '#f1f5f9', wing: '#64748b', head: '#94a3b8', beak: '#f59e0b', accent: '#cbd5e1' };

  const isParrot = species?.silhouette === 'parrot';
  const isRaptor = species?.silhouette === 'raptor';
  const isWater = species?.silhouette === 'water';

  return (
    <svg
      viewBox="0 0 200 200"
      className={`${baseClass} cursor-pointer transition-transform ${danceClass} ${isWarning ? 'opacity-75' : ''}`}
      onClick={onClick}
    >
      <polygon
        points={isParrot ? '58,140 28,175 74,154' : '56,136 32,158 72,148'}
        fill={palette.wing}
      />
      <ellipse cx="102" cy="124" rx={isRaptor ? 44 : 38} ry={isRaptor ? 42 : 34} fill={palette.body} />
      <ellipse cx="106" cy="130" rx={isRaptor ? 30 : 25} ry={isRaptor ? 28 : 22} fill={palette.belly} />
      <ellipse cx="86" cy="124" rx="22" ry="16" fill={palette.wing} transform="rotate(-18 86 124)" />
      <circle cx="116" cy="78" r={isRaptor ? 30 : 26} fill={palette.head} />

      {(species?.id === 'okame_inko' || species?.id === 'kibatan') && (
        <path d="M110 54 Q102 28 122 34 Q116 44 120 54 Z" fill={palette.accent} />
      )}
      {(species?.id === 'okame_inko' || (species?.id === 'kinkacho' && sex === 'male')) && (
        <circle cx="112" cy="86" r="6" fill={palette.accent} opacity="0.9" />
      )}
      {species?.id === 'mejiro' && (
        <circle cx="124" cy="74" r="7" fill="none" stroke="#ffffff" strokeWidth="2.5" />
      )}

      <circle cx="124" cy="74" r="4.5" fill="#0f172a" />
      <circle cx="125.5" cy="72.5" r="1.5" fill="#ffffff" />

      {isWater ? (
        <polygon points="138,74 168,80 138,85" fill={palette.beak} />
      ) : isParrot || isRaptor ? (
        <path d="M138 74 Q156 76 146 92 Q140 86 136 84 Z" fill={palette.beak} />
      ) : (
        <polygon points="138,74 154,80 138,84" fill={palette.beak} />
      )}

      <line x1="94" y1="156" x2="90" y2="174" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />
      <line x1="112" y1="156" x2="116" y2="174" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />

      {dancingMusic && (
        <g fill="#f43f5e" fontSize="22" fontWeight="bold">
          <text x="36" y="54">♪</text>
          <text x="156" y="48">♫</text>
        </g>
      )}
    </svg>
  );
};
