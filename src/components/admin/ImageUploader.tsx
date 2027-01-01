import { useCallback, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, UploadCloud, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { uploadImage, deleteImage } from "@/lib/uploadImage";

interface Props {
  value: string;
  path?: string;
  onChange: (url: string, path?: string) => void;
  label?: string;
}

const ImageUploader = ({ value, path, onChange, label = "Featured image" }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [dragging, setDragging] = useState(false);

  const handleFile = useCallback(
    async (file?: File | null) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) return toast.error("Only image files are supported");
      setBusy(true);
      setPct(5);
      try {
        const res = await uploadImage(file, { onProgress: setPct });
        onChange(res.url, res.path);
        toast.success(`Uploaded (${Math.round(res.size / 1024)} KB, WebP)`);
      } catch (e: any) {
        toast.error(e?.message ?? "Upload failed");
      } finally {
        setBusy(false);
        setPct(0);
      }
    },
    [onChange],
  );

  const remove = async () => {
    if (path) {
      try { await deleteImage(path); } catch { /* ignore */ }
    }
    onChange("", undefined);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={remove} className="text-destructive">
            <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
          </Button>
        )}
      </div>

      {value ? (
        <div className="relative overflow-hidden rounded-lg border border-border">
          <img src={value} alt="Selected preview" loading="lazy" className="w-full max-h-56 object-cover" />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="absolute bottom-2 right-2"
            onClick={() => inputRef.current?.click()}
          >
            Replace
          </Button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]); }}
          onPaste={(e) => {
            const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith("image/"));
            if (item) handleFile(item.getAsFile());
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
            dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
          }`}
        >
          {busy ? (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          ) : (
            <UploadCloud className="h-6 w-6 text-muted-foreground" />
          )}
          <p className="text-sm font-medium text-foreground">Drag &amp; drop, paste, or click to upload</p>
          <p className="text-xs text-muted-foreground">Auto-compressed to WebP · max 1600px</p>
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}>
              <ImagePlus className="h-3.5 w-3.5 mr-1" /> Browse
            </Button>
            <Button type="button" variant="outline" size="sm" className="sm:hidden" onClick={(e) => { e.stopPropagation(); cameraRef.current?.click(); }}>
              <Camera className="h-3.5 w-3.5 mr-1" /> Camera
            </Button>
          </div>
        </div>
      )}

      {busy && <Progress value={pct} className="h-1.5" />}

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
    </div>
  );
};

export default ImageUploader;
