import type { Organ } from "../i18n/merge";
import type { UiDictionary } from "../i18n/types";

export function OrganComparison({
  organ, reference, t,
}: {
  organ: Organ;
  reference: Organ;
  t: UiDictionary;
}) {
  const organs = [organ, reference];
  const rows = [
    [t.modal.system, "system"],
    [t.info.size, "size"],
    [t.info.weight, "weight"],
    [t.info.function, "function"],
  ] as const;

  return (
    <div className="organ-comparison">
      <table className="organ-comparison-table" aria-label={t.compare.title}>
        <thead>
          <tr>
            <td aria-hidden="true" />
            {organs.map((item) => (
              <th key={item.id} scope="col">
                <img
                  className="organ-comparison-art"
                  src={`/anatomy/${item.id}/organ.webp`}
                  width={192}
                  height={192}
                  alt=""
                  decoding="async"
                />
                <span className="organ-comparison-name">{item.name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, field]) => (
            <tr key={field}>
              <th scope="row">{label}</th>
              {organs.map((item) => <td key={item.id}>{item[field]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
