import { getArchitectureOptions, resolveHouseShape } from '../model/architecture';
import type { BuildingParameters } from '../model/parameters';
import { elementById, requireElement } from './elements';

export function bindParameterAvailability() {
  const entrance = requireElement('#entrance-options', HTMLFieldSetElement);
  const entranceNote = elementById('entrance-availability');
  const porchControls = readInputs('[data-param="hasAwning"], [data-param="hasSteps"]');
  const setback = readInputs('[data-param="topSetback"]');
  const flatRoofControls = readInputs('[data-param="hasAirConditioningUnits"], [data-param="hasRoofGarden"]');
  const terrainControls = readInputs('[data-param="showFoliage"], [data-param="basePadding"], #val-basePadding');

  return (parameters: BuildingParameters) => {
    const architecture = getArchitectureOptions(parameters.architecture);
    const houseShape = resolveHouseShape(parameters);
    entrance.disabled = architecture.hasCommercialGroundFloor;
    entranceNote.hidden = !architecture.hasCommercialGroundFloor;
    setDisabled(porchControls, architecture.hasPorch);
    setDisabled(setback, parameters.floors < 2 || houseShape !== 'rectangle');
    setDisabled(flatRoofControls, parameters.roofType !== 'flat');
    setDisabled(terrainControls, !parameters.showBase);
  };
}

function readInputs(selector: string) {
  return document.querySelectorAll<HTMLInputElement>(selector);
}

function setDisabled(inputs: Iterable<HTMLInputElement>, isDisabled: boolean) {
  for (const input of inputs) input.disabled = isDisabled;
}
