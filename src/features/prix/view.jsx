import RecordForm from '../catalogue/RecordForm';
import Fields from './Fields';
import './prix.css';

export default function ViewPrice(props) {
  return <RecordForm {...props} prices Fields={Fields} method="view" />;
}
