import PropTypes from 'prop-types';
import { FormControl, FormLabel, Input, Select, Button, NumberInput, NumberInputField, useForm } from '@chakra-ui/react';

const TourstreckeForm = ({ onAdd }) => {
  const { handleSubmit, reset } = useForm();

  const onSubmit = (values) => {
    onAdd(values);
    reset();
  };

  return (
    <div>
      <h3>Tourstrecke hinzufügen</h3>
      <form onSubmit={handleSubmit(onSubmit)}>
        <FormControl isRequired>
          <FormLabel>Adresse</FormLabel>
          <Input name="adresse" />
        </FormControl>
        <FormControl>
          <FormLabel>Erwartete Ankunftzeit</FormLabel>
          <Input type="time" name="erwartete_ankunftzeit" />
        </FormControl>
        <FormControl isRequired>
          <FormLabel>Laden/Liefern</FormLabel>
          <Select name="laden_liefern" multiple>
            <option value="laden">Laden</option>
            <option value="liefern">Liefern</option>
            <option value="touranfang">Touranfang</option>
            <option value="tourende">Tourende</option>
          </Select>
        </FormControl>
        <FormControl isRequired>
          <FormLabel>Waren</FormLabel>
          <Select name="waren">
            <option value="Fleisch">Fleisch</option>
            <option value="Blumen">Blumen</option>
            <option value="Leergut">Leergut</option>
            <option value="Obst">Obst</option>
            <option value="Gemüse">Gemüse</option>
            <option value="Sonstiges">Sonstiges</option>
          </Select>
        </FormControl>
        <FormControl>
          <FormLabel>Sonstiges Waren</FormLabel>
          <Input name="sonstiges_waren" />
        </FormControl>
        <FormControl>
          <FormLabel>Leergut Info</FormLabel>
          <Input name="leergut_info" />
        </FormControl>
        <FormControl>
          <FormLabel>Temperatur Anforderungen</FormLabel>
          <Input name="temperatur_anforderungen" />
        </FormControl>
        <FormControl>
          <FormLabel>Strecke Kilometer</FormLabel>
          <NumberInput min={0} name="strecke_kilometer">
            <NumberInputField />
          </NumberInput>
        </FormControl>
        <FormControl>
          <FormLabel>Verpackungsart</FormLabel>
          <Select name="verpackungsart">
            <option value="Kisten">Kisten</option>
            <option value="Palletten">Palletten</option>
            <option value="Haken">Haken</option>
          </Select>
        </FormControl>
        <FormControl>
          <FormLabel>Gewicht (in Tonnen)</FormLabel>
          <Input name="gewicht" />
        </FormControl>
        <FormControl>
          <FormLabel>Menge</FormLabel>
          <Input name="menge" />
        </FormControl>
        <Button type="submit" colorScheme="blue" mt={4}>
          Tourstrecke hinzufügen
        </Button>
      </form>
    </div>
  );
};

TourstreckeForm.propTypes = {
  onAdd: PropTypes.func.isRequired,
};

export default TourstreckeForm;