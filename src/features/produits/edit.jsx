import RecordForm from '../catalogue/RecordForm';
import Fields from './Fields';
import './produits.css';

export default function EditProduct({ replace, ...props }) {
  return <RecordForm {...props} Fields={Fields} method={replace ? 'put' : 'patch'} />;
}
