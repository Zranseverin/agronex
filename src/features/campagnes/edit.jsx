import CampaignPage from './CampaignPage';
import CampaignForm from './CampaignForm';

export default function EditCampaign() {
  return <CampaignPage mode="edit">
    {({ current, suffix, attempt }) => <CampaignForm key={`${current.campaign.id}:${attempt}`} campaign={current.campaign} suffix={suffix} />}
  </CampaignPage>;
}
