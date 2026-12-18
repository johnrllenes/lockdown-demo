import { ChapterTrialView, type ChapterTrialViewProps } from './ChapterTrialView';

type Chapter1TrialViewProps = Omit<ChapterTrialViewProps, 'chapterNumber'>;

export function Chapter1TrialView(props: Chapter1TrialViewProps) {
  return <ChapterTrialView chapterNumber={1} {...props} />;
}
