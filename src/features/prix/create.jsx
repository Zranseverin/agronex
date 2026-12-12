import RecordForm from '../catalogue/RecordForm';
import Fields from './Fields';
import './prix.css';

export default function CreatePrice(props) {
  return <RecordForm {...props} prices Fields={Fields} method="post" />;
}
