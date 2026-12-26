import { StatusBadge } from './StatusBadge.jsx';

export function DataTable({ columns, data, onRowClick, emptyMessage = 'No records found', compact = false }) {
  if (!data?.length) {
    return <div className="data-table-empty">{emptyMessage}</div>;
  }

  return (
    <div className={`data-table-wrap${compact ? ' data-table-wrap--compact' : ''}`}>
      <table className="data-table" role="table">
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((col) => (
              <th key={col.key} role="columnheader">{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {data.map((row, i) => (
            <tr
              key={row._id || row.id || i}
              role="row"
              onClick={() => onRowClick?.(row)}
              className={onRowClick ? 'data-table__row--clickable' : undefined}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  role="cell"
                  data-label={typeof col.label === 'string' && col.label ? col.label : (['actions', 'action'].includes(col.key) ? 'Actions' : '')}
                  className={['actions', 'action'].includes(col.key) ? 'data-table__actions' : undefined}
                >
                  <div className="data-table__value">
                    {col.key === 'status' && !col.render ? <StatusBadge status={row.status} /> : col.render ? col.render(row) : row[col.key]}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
