import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ProductVariant } from "@/types/data-types/product/product.types";
import { variantSchema, type SizeOption } from "@/types/validations/product/product";
import { useGetSizesForSelectQuery } from "@/redux/hooks";

type VariantFormInput = z.input<typeof variantSchema>;
export type VariantFormValues = z.output<typeof variantSchema>;

interface VariantSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: ProductVariant | null;
  colorName: string;
  skuPrefix: string;
  onSubmit: (values: VariantFormValues) => Promise<void>;
}

export function VariantSheet({
  open,
  onOpenChange,
  variant,
  colorName,
  skuPrefix,
  onSubmit,
}: VariantSheetProps) {
  const isEditing = Boolean(variant);

  const { data: sizesResponse, isLoading: isSizesLoading } =
    useGetSizesForSelectQuery();
  const sizeOptions = sizesResponse?.data ?? [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const form = useForm<VariantFormInput, any, VariantFormValues>({
    resolver: zodResolver(variantSchema),
    defaultValues: { size: "", sku: "", stockQty: undefined },
  });

  useEffect(() => {
    if (!open) return;
    const initialSize = variant
      ? typeof variant.size === "object" && variant.size !== null
        ? variant.size.size
        : (variant.size as unknown as string)
      : "";

    form.reset(
      variant
        ? { size: initialSize, sku: variant.sku, stockQty: variant.stockQty }
        : { size: "", sku: `${skuPrefix}-`, stockQty: undefined },
    );
  }, [open, variant, skuPrefix, form]);

  const handleSizeChange = (newSize: SizeOption) => {
    const currentSku = form.getValues("sku") || "";
    const prefixWithDash = `${skuPrefix}-`;

    let suffix = "";
    if (currentSku.startsWith(prefixWithDash)) {
      const remainder = currentSku.slice(prefixWithDash.length);
      const matchingSize = sizeOptions.find(
        (s) => remainder.startsWith(`${s.size}-`) || remainder === s.size
      )?.size;
      if (matchingSize) {
        suffix = remainder.startsWith(`${matchingSize}-`)
          ? remainder.slice(matchingSize.length + 1)
          : "";
      } else {
        suffix = remainder;
      }
    }

    const newSku = suffix ? `${skuPrefix}-${newSize}-${suffix}` : `${skuPrefix}-${newSize}-`;
    form.setValue("sku", newSku, { shouldValidate: true });
  };

  const submit = form.handleSubmit(async (values) => {
    await onSubmit(values);
    onOpenChange(false);
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border px-6 py-5">
          <SheetTitle>{isEditing ? "Edit size" : "Add size"}</SheetTitle>
          <SheetDescription>
            {isEditing
              ? `Update stock and identifiers for ${colorName}.`
              : `Create a new size under ${colorName}. A QR label is generated automatically.`}
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6 w-full">
              <FormField
                control={form.control}
                name="size"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Size</FormLabel>
                    <Select
                      onValueChange={(val) => {
                        field.onChange(val);
                        handleSizeChange(val as SizeOption);
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select a size" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {isSizesLoading ? (
                          <div className="flex items-center justify-center p-3 text-sm text-muted-foreground">
                            <Loader2 className="mr-2 size-4 animate-spin" />
                            Loading sizes...
                          </div>
                        ) : sizeOptions.length === 0 ? (
                          <div className="p-3 text-center text-sm text-muted-foreground">
                            No sizes found. Please create sizes first.
                          </div>
                        ) : (
                          sizeOptions.map((item) => (
                            <SelectItem key={item.id} value={item.size}>
                              {item.size}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    <FormDescription>Shown on the shelf label and receipt.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="sku"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SKU</FormLabel>
                    <FormControl>
                      <Input className="font-mono" placeholder={`${skuPrefix}-M`} {...field} />
                    </FormControl>
                    <FormDescription>Must be unique across the catalogue.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="stockQty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Stock on hand</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        className="numeric"
                        value={field.value ?? ""}
                        onChange={(e) => {
                          field.onChange(
                            e.target.value === "" ? undefined : e.target.valueAsNumber,
                          );
                        }}
                        onBlur={field.onBlur}
                        name={field.name}
                        ref={field.ref}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <SheetFooter className="flex-row justify-end gap-2 border-t border-border px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={form.formState.isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting} className="min-w-28">
                {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : null}
                {isEditing ? "Save changes" : "Add size"}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
