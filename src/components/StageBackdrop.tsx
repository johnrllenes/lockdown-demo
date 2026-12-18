import { useEffect, useState } from 'react';
import lockdownTitleCrest from '../assets/images/lockdown_title_crest_1797175835036.jpg';
import stageArchiveWing from '../assets/images/stage_archive_wing_1797175834244.jpg';
import stageCampusCorridor from '../assets/images/stage_campus_corridor_1797424943853.jpg';
import stageCampusGatesNight from '../assets/images/stage_campus_gates_1797595746192.jpg';
import stageCourtyardWalkway from '../assets/images/stage_courtyard_walkway_1797595745826.jpg';
import stageDetentionWing from '../assets/images/stage_detention_wing_1797595745804.jpg';
import stageForumHall from '../assets/images/stage_forum_hall_1797175834208.jpg';
import stageLockdownHall from '../assets/images/stage_lockdown_hall_1797424943835.jpg';
import stageMediaLab from '../assets/images/stage_media_lab_1797595746282.jpg';
import stageServerCorridor from '../assets/images/stage_server_corridor_1797175834724.jpg';
import stageShowdownHall from '../assets/images/stage_showdown_hall_1797595746610.jpg';
import stageTribunalFloor from '../assets/images/stage_tribunal_floor_1797175834178.jpg';
import type { ExtendedStageId } from '../types/app';

export type { ExtendedStageId };

const STAGE_IMAGES: Record<ExtendedStageId, string> = {
  corridor: stageCampusCorridor,
  forum: stageForumHall,
  lockdown_hall: stageLockdownHall,
  tribunal: stageTribunalFloor,
  server: stageServerCorridor,
  archive: stageArchiveWing,
  lockdown: lockdownTitleCrest,
  media_lab: stageMediaLab,
  courtyard_walkway: stageCourtyardWalkway,
  detention_wing: stageDetentionWing,
  showdown_hall: stageShowdownHall,
  campus_gates_night: stageCampusGatesNight,
  commercial_black: '',
};

const STAGE_LABELS: Record<ExtendedStageId, string> = {
  corridor: 'Linkletter University — Corridor',
  forum: 'Linkletter University — Smart Forum Hall',
  lockdown_hall: 'Linkletter University — Smart Forum Hall (Lockdown)',
  tribunal: 'Linkletter University — Class Trial Tribunal Floor',
  server: 'Linkletter University — Server & Terminal Corridor',
  archive: 'Linkletter University — Faculty & Archive Wing',
  lockdown: 'Linkletter University — Atrium Lockdown Gates',
  media_lab: 'Linkletter University — West Wing Media Lab',
  courtyard_walkway: 'Linkletter University — Lower Courtyard Walkway',
  detention_wing: 'Linkletter University — Detention Wing',
  showdown_hall: 'Linkletter University — Final Showdown Hall',
  campus_gates_night: 'Linkletter University — Campus Gates (Night)',
  commercial_black: 'AXIOM Broadcast Interruption',
};

interface StageBackdropProps {
  stage: ExtendedStageId;
  className?: string;
  subtleZoom?: boolean;
}

export function StageBackdrop({
  stage,
  className = '',
  subtleZoom = false,
}: StageBackdropProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [stage]);

  if (stage === 'commercial_black') {
    return (
      <div
        aria-label={STAGE_LABELS.commercial_black}
        className={`absolute inset-0 bg-[#000000] ${className}`}
      />
    );
  }

  return (
    <div
      className={`absolute inset-0 overflow-hidden bg-amber-50 dark:bg-[#0D0708] ${className}`}
    >
      {!failed ? (
        <img
          src={STAGE_IMAGES[stage]}
          alt={STAGE_LABELS[stage]}
          loading="eager"
          decoding="sync"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover object-center opacity-60 transition-transform duration-[4000ms] ease-out dark:opacity-55 ${
            subtleZoom ? 'scale-[1.06]' : 'scale-100'
          }`}
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-yellow-200 via-amber-300 to-orange-500 dark:from-amber-900 dark:via-orange-900 dark:to-orange-950" />
      )}

      {/* Yellow-to-Orange Theme Wash (Light & Dark Modes) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-yellow-300/24 via-amber-400/16 to-orange-600/28 dark:from-yellow-500/12 dark:via-amber-700/18 dark:to-orange-950/55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-orange-100/45 via-amber-50/10 to-yellow-100/20 dark:from-[#0C0704]/72 dark:via-transparent dark:to-[#180D06]/38"
      />
    </div>
  );
}
