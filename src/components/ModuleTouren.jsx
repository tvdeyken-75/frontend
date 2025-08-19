import { useState } from 'react';
import { Button, Table, Thead, Tbody, Tr, Th, Td } from '@chakra-ui/react';
import ModalFormTouren from '@components/ModalFormTouren';

const ModuleTouren = () => {
  const [tours] = useState([]); // Remove setTours since it's unused

  const handleOpenModal = () => {
    // Logic to open modal
  };

  return (
    <div>
      <Button colorScheme="blue" onClick={handleOpenModal}>
        Neue Tour erstellen
      </Button>
      <Table variant="simple">
        <Thead>
          <Tr>
            <Th>Tournummer</Th>
            <Th>Tourdatum</Th>
            <Th>Status</Th>
            <Th>Kunde</Th>
            <Th>Fahrzeug</Th>
            <Th>Fahrer</Th>
            <Th>Brutto</Th>
          </Tr>
        </Thead>
        <Tbody>
          {tours.map((tour) => (
            <Tr key={tour.tournummer}>
              <Td>{tour.tournummer}</Td>
              <Td>{tour.tourdatum}</Td>
              <Td>{tour.status}</Td>
              <Td>{tour.kunde}</Td>
              <Td>{tour.fahrzeug}</Td>
              <Td>{tour.fahrer}</Td>
              <Td>{tour.brutto}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      <ModalFormTouren visible={false} onCancel={() => {}} />
    </div>
  );
};

export default ModuleTouren;