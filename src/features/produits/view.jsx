import RecordForm from '../catalogue/RecordForm';
import Fields from './Fields';
import './produits.css';

export default function ViewProduct(props) {
  return <RecordForm {...props} Fields={Fields} method="view" />;
}
