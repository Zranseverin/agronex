import RecordForm from '../catalogue/RecordForm';
import Fields from './Fields';
import './prix.css';

export default function EditPrice({ replace, ...props }) {
  return <RecordForm {...props} prices Fields={Fields} method={replace ? 'put' : 'patch'} />;
}
