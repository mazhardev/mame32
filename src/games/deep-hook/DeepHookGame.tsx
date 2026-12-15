import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function DeepHookGame() {
  return <CampaignGame gameId="deep-hook" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
