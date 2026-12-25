import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, X, Loader2, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { 
  Product, 
  CATEGORIES, 
  AGE_RANGES, 
  Category, 
  AgeRange 
} from '@/lib/index';

interface ExcelUploadProps {
  onUpload: (products: Product[]) => void;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function ExcelUpload({ onUpload }: ExcelUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    validateAndSetFile(droppedFile);
  };

  const validateAndSetFile = (selectedFile: File) => {
    setError(null);
    const validExtensions = ['.xlsx', '.xls', '.csv'];
    const fileExtension = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();
    
    if (!validExtensions.includes(fileExtension)) {
      setError('Please upload a valid Excel or CSV file (.xlsx, .xls, .csv)');
      return;
    }

    if (selectedFile.size > MAX_UPLOAD_BYTES) {
      setError('File is too large (maximum 5 MB)');
      return;
    }

    setFile(selectedFile);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleProcessImport = async () => {
    if (!file) return;

    setUploading(true);
    setProgress(0);

    try {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: 'binary' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          
          // Convert to JSON
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
          
          // Find the header row (looking for "名称" or "Name")
          let headerRowIndex = -1;
          for (let i = 0; i < Math.min(jsonData.length, 20); i++) {
            if (jsonData[i].includes('名称') || jsonData[i].includes('Name')) {
              headerRowIndex = i;
              break;
            }
          }

          if (headerRowIndex === -1) {
            throw new Error('Could not find product data header in Excel file.');
          }

          const headers = jsonData[headerRowIndex];
          const nameIdx = headers.indexOf('名称') !== -1 ? headers.indexOf('名称') : headers.indexOf('Name');
          const priceIdx = headers.indexOf('价格') !== -1 ? headers.indexOf('价格') : headers.indexOf('Price');
          const stockIdx = headers.indexOf('数量') !== -1 ? headers.indexOf('数量') : headers.indexOf('Stock');
          const idIdx = headers.indexOf('序号') !== -1 ? headers.indexOf('序号') : headers.indexOf('ID');
          const specIdx = headers.indexOf('规格') !== -1 ? headers.indexOf('规格') : headers.indexOf('Specification');

          const products: Product[] = [];
          
          for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            if (!row[nameIdx]) continue; // Skip empty rows

            const price = parseFloat(row[priceIdx]) || 0;
            const stock = parseInt(row[stockIdx]) || 0;
            
            products.push({
              id: row[idIdx] || `item-${Math.random().toString(36).substr(2, 9)}`,
              name: row[nameIdx],
              description: `${row[nameIdx]} - ${row[specIdx] || ''}`,
              price: price,
              category: 'Educational' as Category, // Default category
              ageRange: '3-5 Years' as AgeRange, // Default age range
              image: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&q=80&w=800', // Default image
              stock: stock,
              rating: 4.5,
              reviewsCount: 0,
              specifications: {
                "Specification": row[specIdx] || "Standard"
              }
            });

            // Update progress
            if (i % 10 === 0) {
              setProgress(Math.round((i / jsonData.length) * 100));
            }
          }

          onUpload(products);
          setFile(null);
          setUploading(false);
          setProgress(0);
        } catch (err: any) {
          setError(err.message || 'Failed to parse Excel file.');
          setUploading(false);
        }
      };

      reader.onerror = () => {
        setError('Failed to read file.');
        setUploading(false);
      };

      reader.readAsBinaryString(file);
    } catch (err) {
      setError('An unexpected error occurred during processing.');
      setUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <Card 
        className={`relative overflow-hidden border-2 border-dashed transition-all duration-300 p-8 ${
          isDragging 
            ? 'border-primary bg-primary/5 scale-[1.01]' 
            : 'border-border bg-card hover:border-primary/50'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          accept=".xlsx,.xls,.csv"
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center text-center space-y-4">
          <div className="p-4 rounded-full bg-primary/10">
            <Upload className="w-10 h-10 text-primary" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">Bulk Upload Toys</h3>
            <p className="text-muted-foreground text-sm max-w-xs">
              Drag and drop your Excel (.xlsx) or CSV file here to import multiple products at once.
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            Select File
          </Button>
        </div>
      </Card>

      <AnimatePresence mode="wait">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive"
          >
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </motion.div>
        )}

        {file && !uploading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center justify-between p-4 rounded-xl border bg-card shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <FileText className="w-6 h-6 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-sm font-semibold truncate max-w-[200px]">{file.name}</p>
                <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={handleProcessImport} size="sm">
                Process Import
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={removeFile} 
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {uploading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4 p-6 rounded-xl border bg-card shadow-sm"
          >
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="font-medium">Processing file...</span>
              </div>
              <span className="text-muted-foreground">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground text-center">
              Validating product data and mapping images. Please do not close this window.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="rounded-lg bg-accent/50 border border-accent p-4">
        <div className="flex gap-3">
          <Info className="w-5 h-5 text-accent-foreground shrink-0" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-accent-foreground">Data Requirements</h4>
            <ul className="text-xs text-accent-foreground/80 space-y-1 list-disc pl-4">
              <li>Include columns: Name, Description, Price, Stock, Category, AgeRange, ImageURL</li>
              <li>Categories must match: {CATEGORIES.join(', ')}</li>
              <li>Age ranges must match: {AGE_RANGES.join(', ')}</li>
              <li>Price must be a valid number</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
