import 'ag-grid-react';

declare module 'ag-grid-react' {
    interface AgGridReactProps<TData = any> {
        immutableData?: boolean;
        getRowId?: (params: { data: TData; api: any }) => string;
        rowAnimation?: 'none' | 'slide' | 'fade' | 'move';
    }
}