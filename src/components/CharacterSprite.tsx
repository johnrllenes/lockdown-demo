import { motion } from 'motion/react';
import alexAngryImg from '../assets/sprites/alex_angry.png';
import alexHappyImg from '../assets/sprites/alex_happy.png';
import alexHurtChestImg from '../assets/sprites/alex_hurt_chest.png';
import alexHurtCollapseImg from '../assets/sprites/alex_hurt_collapse.png';
import alexHurtHeadacheImg from '../assets/sprites/alex_hurt_headache.png';
import alexHurtStaggeredImg from '../assets/sprites/alex_hurt_staggered.png';
import alexMoreDeterminedImg from '../assets/sprites/alex_more_determined.png';
import alexMoreEmbarrassedImg from '../assets/sprites/alex_more_embarrassed.png';
import alexMorePanickedImg from '../assets/sprites/alex_more_panicked.png';
import alexMoreRelievedImg from '../assets/sprites/alex_more_relieved.png';
import alexMoreTalkingHappyImg from '../assets/sprites/alex_more_talking_happy.png';
import alexMoreWorriedImg from '../assets/sprites/alex_more_worried.png';
import alexNormalImg from '../assets/sprites/alex_normal.png';
import alexSadImg from '../assets/sprites/alex_sad.png';
import alexShockedImg from '../assets/sprites/alex_shocked.png';
import alexTalkingImg from '../assets/sprites/alex_talking.png';
import alexThinkingImg from '../assets/sprites/alex_thinking.png';
import axiomEvilAngryImg from '../assets/sprites/axiom_evil_angry.png';
import axiomEvilAnnoyedImg from '../assets/sprites/axiom_evil_annoyed.png';
import axiomEvilHappyImg from '../assets/sprites/axiom_evil_happy.png';
import axiomEvilLaughImg from '../assets/sprites/axiom_evil_laugh.png';
import axiomEvilTalkingImg from '../assets/sprites/axiom_evil_talking.png';
import axiomNormalImg from '../assets/sprites/axiom_normal.png';
import dimitriAngryImg from '../assets/sprites/dimitri_angry.png';
import dimitriHappyImg from '../assets/sprites/dimitri_happy.png';
import dimitriNormalImg from '../assets/sprites/dimitri_normal.png';
import dimitriSadImg from '../assets/sprites/dimitri_sad.png';
import dimitriShockedImg from '../assets/sprites/dimitri_shocked.png';
import dimitriTalkingImg from '../assets/sprites/dimitri_talking.png';
import dimitriThinkingImg from '../assets/sprites/dimitri_thinking.png';
import dimitriWorriedImg from '../assets/sprites/dimitri_worried.png';
import hanaAngryImg from '../assets/sprites/hana_angry.png';
import hanaHappyImg from '../assets/sprites/hana_happy.png';
import hanaNormalImg from '../assets/sprites/hana_normal.png';
import hanaSadImg from '../assets/sprites/hana_sad.png';
import hanaShockedImg from '../assets/sprites/hana_shocked.png';
import hanaTalkingImg from '../assets/sprites/hana_talking.png';
import hanaThinkingImg from '../assets/sprites/hana_thinking.png';
import hanaWorriedImg from '../assets/sprites/hana_worried.png';
import lukasAngryImg from '../assets/sprites/lukas_angry.png';
import lukasAnnoyedImg from '../assets/sprites/lukas_annoyed.png';
import lukasHappyImg from '../assets/sprites/lukas_happy.png';
import lukasMastermindColdImg from '../assets/sprites/lukas_mastermind_cold.png';
import lukasMastermindSchemingImg from '../assets/sprites/lukas_mastermind_scheming.png';
import lukasMastermindSmugImg from '../assets/sprites/lukas_mastermind_smug.png';
import lukasMastermindUnhingedImg from '../assets/sprites/lukas_mastermind_unhinged.png';
import lukasMutedWorriedImg from '../assets/sprites/lukas_muted_worried.png';
import lukasNormalImg from '../assets/sprites/lukas_normal.png';
import lukasSadImg from '../assets/sprites/lukas_sad.png';
import lukasShockedImg from '../assets/sprites/lukas_shocked.png';
import lukasTalkingImg from '../assets/sprites/lukas_talking.png';
import lukasThinkingImg from '../assets/sprites/lukas_thinking.png';
import lukasWorriedImg from '../assets/sprites/lukas_worried.png';
import marcoAngryImg from '../assets/sprites/marco_angry.png';
import marcoAnnoyedImg from '../assets/sprites/marco_annoyed.png';
import marcoHappyImg from '../assets/sprites/marco_happy.png';
import marcoMutedWorriedImg from '../assets/sprites/marco_muted_worried.png';
import marcoNormalImg from '../assets/sprites/marco_normal.png';
import marcoSadImg from '../assets/sprites/marco_sad.png';
import marcoShockedImg from '../assets/sprites/marco_shocked.png';
import marcoTalkingImg from '../assets/sprites/marco_talking.png';
import marcoThinkingImg from '../assets/sprites/marco_thinking.png';
import marcoWorriedImg from '../assets/sprites/marco_worried.png';
import mylesAngryImg from '../assets/sprites/myles_angry.png';
import mylesAnnoyedImg from '../assets/sprites/myles_annoyed.png';
import mylesHappyImg from '../assets/sprites/myles_happy.png';
import mylesMutedWorriedImg from '../assets/sprites/myles_muted_worried.png';
import mylesNormalImg from '../assets/sprites/myles_normal.png';
import mylesSadImg from '../assets/sprites/myles_sad.png';
import mylesShockedImg from '../assets/sprites/myles_shocked.png';
import mylesTalkingImg from '../assets/sprites/myles_talking.png';
import mylesThinkingImg from '../assets/sprites/myles_thinking.png';
import mylesWorriedImg from '../assets/sprites/myles_worried.png';
import roseAngryImg from '../assets/sprites/rose_angry.png';
import roseAnnoyedImg from '../assets/sprites/rose_annoyed.png';
import roseHappyImg from '../assets/sprites/rose_happy.png';
import roseMutedWorriedImg from '../assets/sprites/rose_muted_worried.png';
import roseNormalImg from '../assets/sprites/rose_normal.png';
import roseSadImg from '../assets/sprites/rose_sad.png';
import roseShockedImg from '../assets/sprites/rose_shocked.png';
import roseTalkingImg from '../assets/sprites/rose_talking.png';
import roseThinkingImg from '../assets/sprites/rose_thinking.png';
import roseWorriedImg from '../assets/sprites/rose_worried.png';
import soraAngryImg from '../assets/sprites/sora_angry.png';
import soraAnnoyedImg from '../assets/sprites/sora_annoyed.png';
import soraHappyImg from '../assets/sprites/sora_happy.png';
import soraMutedWorriedImg from '../assets/sprites/sora_muted_worried.png';
import soraNormalImg from '../assets/sprites/sora_normal.png';
import soraSadImg from '../assets/sprites/sora_sad.png';
import soraShockedImg from '../assets/sprites/sora_shocked.png';
import soraTalkingImg from '../assets/sprites/sora_talking.png';
import soraThinkingImg from '../assets/sprites/sora_thinking.png';
import soraWorriedImg from '../assets/sprites/sora_worried.png';
import type { CharacterEmotion, CharacterId } from '../types/app';

const buildFallbackEmotionSet = (
  base: Pick<
    Record<CharacterEmotion, string>,
    | 'normal'
    | 'talking'
    | 'talking_happy'
    | 'smiling'
    | 'evil_laugh'
    | 'worried'
    | 'scared'
    | 'angry'
    | 'shocked'
    | 'thinking'
    | 'embarrassed'
    | 'determined'
    | 'relieved'
    | 'panicked'
    | 'mute_masked'
    | 'hurt_chest'
    | 'hurt_headache'
    | 'hurt_staggered'
    | 'hurt_collapse'
  >
): Record<CharacterEmotion, string> => ({
  ...base,
  bruised_hurt: base.scared,
  bruised_dazed: base.worried,
  bruised_talking: base.talking,
  mastermind_cold: base.normal,
  mastermind_smug: base.smiling,
  mastermind_scheming: base.thinking,
  mastermind_unhinged: base.angry,
  mastermind_explaining: base.talking,
});

const CHARACTER_SPRITE_SETS: Record<
  CharacterId,
  Record<CharacterEmotion, string>
> = {
  Alex: buildFallbackEmotionSet({
    normal: alexNormalImg,
    talking: alexTalkingImg,
    talking_happy: alexMoreTalkingHappyImg,
    smiling: alexHappyImg,
    evil_laugh: alexHappyImg,
    worried: alexMoreWorriedImg,
    scared: alexSadImg,
    angry: alexAngryImg,
    shocked: alexShockedImg,
    thinking: alexThinkingImg,
    embarrassed: alexMoreEmbarrassedImg,
    determined: alexMoreDeterminedImg,
    relieved: alexMoreRelievedImg,
    panicked: alexMorePanickedImg,
    mute_masked: alexSadImg,
    hurt_chest: alexHurtChestImg,
    hurt_headache: alexHurtHeadacheImg,
    hurt_staggered: alexHurtStaggeredImg,
    hurt_collapse: alexHurtCollapseImg,
  }),
  Dimitri: buildFallbackEmotionSet({
    normal: dimitriNormalImg,
    talking: dimitriTalkingImg,
    talking_happy: dimitriHappyImg,
    smiling: dimitriHappyImg,
    evil_laugh: dimitriHappyImg,
    worried: dimitriWorriedImg,
    scared: dimitriSadImg,
    angry: dimitriAngryImg,
    shocked: dimitriShockedImg,
    thinking: dimitriThinkingImg,
    embarrassed: dimitriWorriedImg,
    determined: dimitriAngryImg,
    relieved: dimitriHappyImg,
    panicked: dimitriShockedImg,
    mute_masked: dimitriSadImg,
    hurt_chest: dimitriShockedImg,
    hurt_headache: dimitriWorriedImg,
    hurt_staggered: dimitriSadImg,
    hurt_collapse: dimitriSadImg,
  }),
  Hana: buildFallbackEmotionSet({
    normal: hanaNormalImg,
    talking: hanaTalkingImg,
    talking_happy: hanaHappyImg,
    smiling: hanaHappyImg,
    evil_laugh: hanaHappyImg,
    worried: hanaWorriedImg,
    scared: hanaSadImg,
    angry: hanaAngryImg,
    shocked: hanaShockedImg,
    thinking: hanaThinkingImg,
    embarrassed: hanaWorriedImg,
    determined: hanaTalkingImg,
    relieved: hanaHappyImg,
    panicked: hanaShockedImg,
    mute_masked: hanaSadImg,
    hurt_chest: hanaShockedImg,
    hurt_headache: hanaWorriedImg,
    hurt_staggered: hanaSadImg,
    hurt_collapse: hanaSadImg,
  }),
  Lukas: {
    normal: lukasNormalImg,
    talking: lukasTalkingImg,
    talking_happy: lukasHappyImg,
    smiling: lukasHappyImg,
    evil_laugh: lukasMastermindUnhingedImg,
    worried: lukasWorriedImg,
    scared: lukasSadImg,
    angry: lukasAngryImg,
    shocked: lukasShockedImg,
    thinking: lukasThinkingImg,
    embarrassed: lukasWorriedImg,
    determined: lukasAnnoyedImg,
    relieved: lukasHappyImg,
    panicked: lukasShockedImg,
    mute_masked: lukasMutedWorriedImg,
    hurt_chest: lukasShockedImg,
    hurt_headache: lukasWorriedImg,
    hurt_staggered: lukasSadImg,
    hurt_collapse: lukasSadImg,
    bruised_hurt: lukasSadImg,
    bruised_dazed: lukasWorriedImg,
    bruised_talking: lukasTalkingImg,
    mastermind_cold: lukasMastermindColdImg,
    mastermind_smug: lukasMastermindSmugImg,
    mastermind_scheming: lukasMastermindSchemingImg,
    mastermind_unhinged: lukasMastermindUnhingedImg,
    mastermind_explaining: lukasMastermindColdImg,
  },
  Marco: buildFallbackEmotionSet({
    normal: marcoNormalImg,
    talking: marcoTalkingImg,
    talking_happy: marcoHappyImg,
    smiling: marcoHappyImg,
    evil_laugh: marcoHappyImg,
    worried: marcoWorriedImg,
    scared: marcoSadImg,
    angry: marcoAngryImg,
    shocked: marcoShockedImg,
    thinking: marcoThinkingImg,
    embarrassed: marcoWorriedImg,
    determined: marcoAnnoyedImg,
    relieved: marcoHappyImg,
    panicked: marcoShockedImg,
    mute_masked: marcoMutedWorriedImg,
    hurt_chest: marcoShockedImg,
    hurt_headache: marcoWorriedImg,
    hurt_staggered: marcoSadImg,
    hurt_collapse: marcoSadImg,
  }),
  Rose: buildFallbackEmotionSet({
    normal: roseNormalImg,
    talking: roseTalkingImg,
    talking_happy: roseHappyImg,
    smiling: roseHappyImg,
    evil_laugh: roseHappyImg,
    worried: roseWorriedImg,
    scared: roseSadImg,
    angry: roseAngryImg,
    shocked: roseShockedImg,
    thinking: roseThinkingImg,
    embarrassed: roseWorriedImg,
    determined: roseAnnoyedImg,
    relieved: roseHappyImg,
    panicked: roseShockedImg,
    mute_masked: roseMutedWorriedImg,
    hurt_chest: roseShockedImg,
    hurt_headache: roseWorriedImg,
    hurt_staggered: roseSadImg,
    hurt_collapse: roseSadImg,
  }),
  Myles: buildFallbackEmotionSet({
    normal: mylesNormalImg,
    talking: mylesTalkingImg,
    talking_happy: mylesHappyImg,
    smiling: mylesHappyImg,
    evil_laugh: mylesHappyImg,
    worried: mylesWorriedImg,
    scared: mylesSadImg,
    angry: mylesAngryImg,
    shocked: mylesShockedImg,
    thinking: mylesThinkingImg,
    embarrassed: mylesWorriedImg,
    determined: mylesAnnoyedImg,
    relieved: mylesHappyImg,
    panicked: mylesShockedImg,
    mute_masked: mylesMutedWorriedImg,
    hurt_chest: mylesShockedImg,
    hurt_headache: mylesWorriedImg,
    hurt_staggered: mylesSadImg,
    hurt_collapse: mylesSadImg,
  }),
  Sora: buildFallbackEmotionSet({
    normal: soraNormalImg,
    talking: soraTalkingImg,
    talking_happy: soraHappyImg,
    smiling: soraHappyImg,
    evil_laugh: soraHappyImg,
    worried: soraWorriedImg,
    scared: soraSadImg,
    angry: soraAngryImg,
    shocked: soraShockedImg,
    thinking: soraThinkingImg,
    embarrassed: soraWorriedImg,
    determined: soraAnnoyedImg,
    relieved: soraHappyImg,
    panicked: soraShockedImg,
    mute_masked: soraMutedWorriedImg,
    hurt_chest: soraShockedImg,
    hurt_headache: soraWorriedImg,
    hurt_staggered: soraSadImg,
    hurt_collapse: soraSadImg,
  }),
  AXIOM: buildFallbackEmotionSet({
    normal: axiomNormalImg,
    talking: axiomEvilTalkingImg,
    talking_happy: axiomEvilHappyImg,
    smiling: axiomEvilHappyImg,
    evil_laugh: axiomEvilLaughImg,
    worried: axiomEvilAnnoyedImg,
    scared: axiomEvilAnnoyedImg,
    angry: axiomEvilAngryImg,
    shocked: axiomEvilHappyImg,
    thinking: axiomEvilAnnoyedImg,
    embarrassed: axiomEvilAnnoyedImg,
    determined: axiomEvilTalkingImg,
    relieved: axiomEvilHappyImg,
    panicked: axiomEvilAngryImg,
    mute_masked: axiomNormalImg,
    hurt_chest: axiomEvilAngryImg,
    hurt_headache: axiomEvilAnnoyedImg,
    hurt_staggered: axiomEvilAngryImg,
    hurt_collapse: axiomEvilAngryImg,
  }),
  'Police Officer': buildFallbackEmotionSet({
    normal: '',
    talking: '',
    talking_happy: '',
    smiling: '',
    evil_laugh: '',
    worried: '',
    scared: '',
    angry: '',
    shocked: '',
    thinking: '',
    embarrassed: '',
    determined: '',
    relieved: '',
    panicked: '',
    mute_masked: '',
    hurt_chest: '',
    hurt_headache: '',
    hurt_staggered: '',
    hurt_collapse: '',
  }),
  Reporter: buildFallbackEmotionSet({
    normal: '',
    talking: '',
    talking_happy: '',
    smiling: '',
    evil_laugh: '',
    worried: '',
    scared: '',
    angry: '',
    shocked: '',
    thinking: '',
    embarrassed: '',
    determined: '',
    relieved: '',
    panicked: '',
    mute_masked: '',
    hurt_chest: '',
    hurt_headache: '',
    hurt_staggered: '',
    hurt_collapse: '',
  }),
};

export const CHAR_HEAD_SCALE: Record<Exclude<CharacterId, 'AXIOM'>, number> = {
  Alex: 1.0,
  Dimitri: 1.13,
  Hana: 1.02,
  Marco: 0.96,
  Lukas: 0.9,
  Rose: 0.88,
  Myles: 0.86,
  Sora: 0.9,
  'Police Officer': 0.96,
  Reporter: 0.94,
};

const ALEX_HURT_SCALE: Partial<Record<CharacterEmotion, number>> = {
  hurt_chest: 1.11,
  hurt_collapse: 1.15,
  hurt_staggered: 1.13,
  hurt_headache: 1.0,
};

export const EMOTION_LABELS: Record<CharacterEmotion, string> = {
  normal: 'Normal',
  talking: 'Talking',
  talking_happy: 'Talking Happy',
  smiling: 'Happy',
  evil_laugh: 'Evil Laugh',
  worried: 'Worried',
  scared: 'Sad',
  angry: 'Angry',
  shocked: 'Shocked',
  thinking: 'Thinking',
  embarrassed: 'Embarrassed',
  determined: 'Determined',
  relieved: 'Relieved',
  panicked: 'Panicked',
  mute_masked: 'Muted',
  hurt_chest: 'Hurt — Chest Impact',
  hurt_headache: 'Hurt — Severe Headache',
  hurt_staggered: 'Hurt — Staggered Pain',
  hurt_collapse: 'Hurt — Collapsing Agony',
  bruised_hurt: 'Bruised — Hurt',
  bruised_dazed: 'Bruised — Dazed',
  bruised_talking: 'Bruised — Talking',
  mastermind_cold: 'Mastermind — Cold',
  mastermind_smug: 'Mastermind — Smug',
  mastermind_scheming: 'Mastermind — Scheming',
  mastermind_unhinged: 'Mastermind — Unhinged',
  mastermind_explaining: 'Mastermind — Explaining',
};

interface CharacterSpriteProps {
  character: CharacterId;
  emotion?: CharacterEmotion;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function CharacterSprite({
  character,
  emotion = 'normal',
  className = '',
  size = 'lg',
}: CharacterSpriteProps) {
  const heightClass =
    size === 'sm'
      ? 'h-24'
      : size === 'md'
        ? 'h-56'
        : size === 'xl'
          ? 'h-[54vh] sm:h-[63vh] md:h-[68vh] lg:h-[70vh]'
          : 'h-[230px] sm:h-[275px] md:h-[310px]';

  const axiomHeightClass =
    size === 'xl'
      ? 'h-[270px] sm:h-[340px] md:h-[390px] lg:h-[430px] max-h-[54vh]'
      : heightClass;

  const spriteSet = CHARACTER_SPRITE_SETS[character];
  const spriteSrc = spriteSet[emotion] ?? spriteSet.normal;

  if (character === 'AXIOM') {
    const isLaughOrAngry = emotion === 'evil_laugh' || emotion === 'angry';
    return (
      <div
        className={`relative flex items-end justify-center select-none ${axiomHeightClass} w-auto max-w-[92vw] pb-2 ${className}`}
        aria-label={`AXIOM (${EMOTION_LABELS[emotion]})`}
      >
        <motion.div
          animate={
            emotion === 'evil_laugh'
              ? { y: [0, -5, 1, -4, 0], scale: [1, 1.02, 0.99, 1.02, 1] }
              : emotion === 'angry'
                ? { x: [0, -2, 2, -1, 0], scale: [1, 1.015, 1] }
                : { y: [0, -2, 0] }
          }
          transition={{
            repeat: Infinity,
            duration: isLaughOrAngry ? 0.55 : 2.6,
            ease: 'easeInOut',
          }}
          className="flex h-[84%] w-auto items-end justify-center"
        >
          <img
            src={spriteSrc}
            alt={`AXIOM - ${EMOTION_LABELS[emotion]}`}
            loading="eager"
            decoding="sync"
            className={`h-full w-auto max-w-none object-contain object-bottom ${
              emotion === 'angry'
                ? 'drop-shadow-[0_14px_34px_rgba(239,68,68,0.5)]'
                : 'drop-shadow-[0_14px_34px_rgba(16,185,129,0.42)]'
            }`}
          />
        </motion.div>
      </div>
    );
  }

  if (character === 'Police Officer' || character === 'Reporter') {
    const isOfficer = character === 'Police Officer';
    return (
      <div
        className={`relative flex items-end justify-center select-none ${heightClass} w-auto max-w-[92vw] ${className}`}
        aria-label={`${character} (${EMOTION_LABELS[emotion]})`}
      >
        <svg
          viewBox="0 0 260 360"
          className="h-full w-auto drop-shadow-[0_14px_26px_rgba(0,0,0,0.72)]"
        >
          {/* Shoulders / Suit */}
          <path
            d="M36 360 L54 240 Q72 214 130 214 Q188 214 206 240 L224 360 Z"
            fill={isOfficer ? '#1E293B' : '#334155'}
            stroke="#0F172A"
            strokeWidth="4"
          />
          {isOfficer ? (
            <>
              <path d="M106 218 L130 264 L154 218 Z" fill="#0F172A" />
              <polygon points="164,254 176,248 184,260 176,274 164,268" fill="#FBBF24" />
              <rect x="64" y="250" width="24" height="10" rx="2" fill="#38BDF8" />
            </>
          ) : (
            <>
              <path d="M110 216 L130 286 L150 216 Z" fill="#F8FAFC" />
              <path d="M124 228 L136 228 L133 282 L127 282 Z" fill="#DC2626" />
              {/* Press Badge & Mic */}
              <rect x="164" y="252" width="30" height="20" rx="3" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
              <rect x="176" y="188" width="12" height="58" rx="4" fill="#1E293B" />
              <ellipse cx="182" cy="182" rx="14" ry="18" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
            </>
          )}
          {/* Neck */}
          <rect x="114" y="180" width="32" height="40" rx="10" fill={isOfficer ? '#E2B49A' : '#ECC6AD'} />
          {/* Head */}
          <ellipse
            cx="130"
            cy="132"
            rx="46"
            ry="56"
            fill={isOfficer ? '#E8BEA4' : '#F2CDB5'}
            stroke="#1E293B"
            strokeWidth="3.5"
          />
          {/* Eyes & Brows */}
          <path d="M98 118 Q109 114 118 118" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M142 118 Q151 114 162 118" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="109" cy="130" rx="6" ry="7" fill="#0F172A" />
          <ellipse cx="151" cy="130" rx="6" ry="7" fill="#0F172A" />
          <circle cx="111" cy="128" r="2" fill="#FFFFFF" />
          <circle cx="153" cy="128" r="2" fill="#FFFFFF" />
          {/* Nose & Mouth */}
          <path d="M129 138 L127 148 L133 150" fill="none" stroke="#A1624B" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d={isOfficer ? 'M116 164 L144 164' : 'M116 162 Q130 169 144 162'}
            fill="none"
            stroke="#7C2D12"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Hair / Hat */}
          {isOfficer ? (
            <>
              <path d="M78 106 Q130 62 182 106 Z" fill="#0F172A" />
              <ellipse cx="130" cy="104" rx="52" ry="11" fill="#020617" />
              <circle cx="130" cy="84" r="9" fill="#FBBF24" />
            </>
          ) : (
            <path
              d="M80 124 Q82 68 130 66 Q178 68 180 124 Q166 94 130 96 Q94 94 80 124 Z"
              fill="#3F271E"
            />
          )}
        </svg>
      </div>
    );
  }

  const isHurtPose = emotion.startsWith('hurt_');
  const isBruisedLukas = character === 'Lukas' && emotion.startsWith('bruised_');
  const headScale =
    character === 'Alex' && isHurtPose
      ? ALEX_HURT_SCALE[emotion] ?? 1.12
      : CHAR_HEAD_SCALE[character] ?? 1;

  const isAlexHurt = character === 'Alex' && isHurtPose;
  const scaleOrigin = size === 'lg' ? 'top center' : 'bottom center';

  return (
    <div
      className={`relative flex items-end justify-center select-none ${heightClass} w-auto max-w-[92vw] ${className}`}
      aria-label={`${character} (${EMOTION_LABELS[emotion]})`}
    >
      <motion.div
        style={{ transformOrigin: scaleOrigin }}
        animate={
          isAlexHurt
            ? {
                scale: headScale,
                y: [0, 3.5, 0],
                scaleY: [1, 0.982, 1],
              }
            : {
                scale: headScale,
                y: 0,
                scaleY: 1,
              }
        }
        transition={
          isAlexHurt
            ? {
                scale: { duration: 0.2 },
                y: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' },
                scaleY: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' },
              }
            : { duration: 0.2 }
        }
        className="relative flex h-full w-auto items-end justify-center"
      >
        <img
          src={spriteSrc}
          alt={`${character} - ${EMOTION_LABELS[emotion]}`}
          loading="eager"
          decoding="sync"
          className={`h-full w-auto max-w-none object-contain object-bottom ${
            isHurtPose
              ? 'drop-shadow-[0_14px_30px_rgba(225,29,72,0.62)]'
              : 'drop-shadow-[0_14px_26px_rgba(0,0,0,0.72)]'
          }`}
        />
        {isBruisedLukas && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            className="pointer-events-none absolute top-[23%] left-[53%] h-[7%] w-[10%] opacity-85"
          >
            <ellipse cx="48" cy="48" rx="34" ry="22" fill="rgba(126, 34, 206, 0.48)" />
            <ellipse cx="52" cy="52" rx="20" ry="12" fill="rgba(180, 83, 9, 0.36)" />
            <line x1="34" y1="45" x2="62" y2="51" stroke="rgba(153, 27, 27, 0.72)" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        )}
      </motion.div>
    </div>
  );
}
