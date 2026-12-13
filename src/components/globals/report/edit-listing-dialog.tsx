"use client";

import { CalendarPlusIcon, HouseIcon, Trash2Icon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogMedia,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import {
  type ListingData,
  listingInputSchema,
  PROPERTY_TYPES,
} from "@/lib/report-sections";
import { DatePicker } from "@/components/globals/date-picker";
import {
  MAX_OPEN_HOUSES,
  type OpenHouse,
  openHouseSchema,
  upcomingOpenHouses,
} from "@/lib/open-house";
import { useTRPC } from "@/trpc/client";
import {
  CONDO_FEE_COVERS,
  type CondoFeeCover,
  isCondoType,
} from "@/lib/condo-fee";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useSellerTools } from "./seller-tools";
import { errorText, notify } from "@/lib/notify";

type Values = {
  unitNumber: string;
  propertyType: string;
  bedrooms: string;
  bathrooms: string;
  squareFeet: string;
  listPrice: string;
  condoFee: string;
};
type FieldName = keyof Values;

export function EditListingDialog({
  reportId,
  unitNumber,
  listing,
  open,
  onOpenChange,
  onSaved,
}: {
  reportId: string;
  unitNumber: string | null;
  listing: ListingData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Values>({
    unitNumber: unitNumber ?? "",
    propertyType: listing?.propertyType ?? "",
    bedrooms: listing?.bedrooms?.toString() ?? "",
    bathrooms: listing?.bathrooms?.toString() ?? "",
    squareFeet: listing?.squareFeet?.toString() ?? "",
    listPrice: listing?.listPrice?.toString() ?? "",
    condoFee: listing?.condoFee?.toString() ?? "",
  });
  const [feeCovers, setFeeCovers] = useState<CondoFeeCover[]>(
    () => listing?.condoFeeIncludes ?? [],
  );
  const [errors, setErrors] = useState<Partial<Record<FieldName, string[]>>>(
    {},
  );
  // Past ones drop off when the dialog opens (and so on the next save).
  const [openHouses, setOpenHouses] = useState<OpenHouse[]>(() =>
    upcomingOpenHouses(listing?.openHouses),
  );
  const [slotErrors, setSlotErrors] = useState<(string | null)[]>([]);
  const seller = useSellerTools() === true;

  const toInput = (v: Values) => ({
    unitNumber: v.unitNumber,
    propertyType: (v.propertyType || null) as
      (typeof PROPERTY_TYPES)[number] | null,
    bedrooms: v.bedrooms,
    bathrooms: v.bathrooms,
    squareFeet: v.squareFeet.replace(/[,\s]/g, ""),
    listPrice: v.listPrice.replace(/[$,\s]/g, ""),
    condoFee: v.condoFee.replace(/[$,\s]/g, ""),
    condoFeeIncludes: feeCovers,
    // No longer asked for: an older analysis keeps what it has.
    features: listing?.features ?? "",
    openHouses,
  });

  const mutation = useMutation(
    trpc.report.updateListing.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: trpc.report.byId.queryKey({ id: reportId }),
        });
        onOpenChange(false);
        notify.success("Listing details saved");
        onSaved?.();
      },
      onError: (error) =>
        notify.error("Couldn't save the listing details", {
          description: errorText(error, "Check the values and try again."),
        }),
    }),
  );

  const set = (name: FieldName) => (value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = toInput(values);
    const badSlots = openHouses.map((slot) => {
      const check = openHouseSchema.safeParse(slot);
      return check.success
        ? null
        : (check.error.issues[0]?.message ?? "Check this one");
    });
    setSlotErrors(badSlots);
    const parsed = listingInputSchema.safeParse(input);
    if (badSlots.some(Boolean) || !parsed.success) {
      if (parsed.success) return;
      setErrors(z.flattenError(parsed.error).fieldErrors as typeof errors);
      return;
    }
    mutation.mutate({ id: reportId, ...input });
  };

  const error = (name: FieldName) =>
    errors[name]?.length ? (
      <FieldError className="text-destructive-foreground">
        {errors[name]![0]}
      </FieldError>
    ) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={onSubmit} noValidate>
          <DialogHeader>
            <DialogMedia>
              <HouseIcon />
            </DialogMedia>
            <DialogTitle>Property details</DialogTitle>
            <DialogDescription className="text-foreground/65">
              The basics fill in the calculators and make the AI copy specific
              to this home. All optional.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup className="my-6 gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="propertyType">Property type</FieldLabel>
                <NativeSelect
                  id="propertyType"
                  className="w-full"
                  value={values.propertyType}
                  onChange={(e) => set("propertyType")(e.target.value)}
                >
                  <NativeSelectOption value="">
                    Not specified
                  </NativeSelectOption>
                  {PROPERTY_TYPES.map((type) => (
                    <NativeSelectOption key={type} value={type}>
                      {type}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="unitNumber">Unit number</FieldLabel>
                <Input
                  id="unitNumber"
                  value={values.unitNumber}
                  onChange={(e) => set("unitNumber")(e.target.value)}
                  placeholder="e.g. 1203"
                  aria-invalid={Boolean(errors.unitNumber)}
                />
                {error("unitNumber")}
              </Field>
              <Field>
                <FieldLabel htmlFor="bedrooms">Bedrooms</FieldLabel>
                <Input
                  id="bedrooms"
                  inputMode="decimal"
                  value={values.bedrooms}
                  onChange={(e) => set("bedrooms")(e.target.value)}
                  placeholder="e.g. 3"
                  aria-invalid={Boolean(errors.bedrooms)}
                />
                {error("bedrooms")}
              </Field>
              <Field>
                <FieldLabel htmlFor="bathrooms">Bathrooms</FieldLabel>
                <Input
                  id="bathrooms"
                  inputMode="decimal"
                  value={values.bathrooms}
                  onChange={(e) => set("bathrooms")(e.target.value)}
                  placeholder="e.g. 2.5"
                  aria-invalid={Boolean(errors.bathrooms)}
                />
                {error("bathrooms")}
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="listPrice">List price</FieldLabel>
                <Input
                  id="listPrice"
                  inputMode="numeric"
                  value={values.listPrice}
                  onChange={(e) => set("listPrice")(e.target.value)}
                  placeholder="e.g. 1,299,000"
                  aria-invalid={Boolean(errors.listPrice)}
                />
                {error("listPrice")}
              </Field>
              <Field>
                <FieldLabel htmlFor="squareFeet">Size (sq ft)</FieldLabel>
                <Input
                  id="squareFeet"
                  inputMode="numeric"
                  value={values.squareFeet}
                  onChange={(e) => set("squareFeet")(e.target.value)}
                  placeholder="e.g. 1,450"
                  aria-invalid={Boolean(errors.squareFeet)}
                />
                {error("squareFeet")}
              </Field>
            </div>
            {/* Condos (or a fee already given): the fee and what it covers,
                for the fee check and the calculators. */}
            {(isCondoType(values.propertyType) || values.condoFee !== "") && (
              <FieldSet>
                <FieldLegend variant="label">Condo fee</FieldLegend>
                <Field>
                  <FieldLabel htmlFor="condoFee" className="sr-only">
                    Condo fee per month
                  </FieldLabel>
                  <InputGroup className="sm:w-1/2">
                    <InputGroupAddon>$</InputGroupAddon>
                    <InputGroupInput
                      id="condoFee"
                      inputMode="decimal"
                      value={values.condoFee}
                      onChange={(e) => set("condoFee")(e.target.value)}
                      placeholder="e.g. 650"
                      aria-invalid={Boolean(errors.condoFee)}
                    />
                    <InputGroupAddon align="inline-end">/ month</InputGroupAddon>
                  </InputGroup>
                  {error("condoFee")}
                </Field>
                <Field>
                  <FieldLabel id="feeCoversLabel">What it covers</FieldLabel>
                  <ToggleGroup
                    multiple
                    aria-labelledby="feeCoversLabel"
                    value={feeCovers}
                    onValueChange={(v) => setFeeCovers(v as CondoFeeCover[])}
                    variant="outline"
                    size="sm"
                    spacing={1.5}
                    className="w-full flex-wrap"
                  >
                    {CONDO_FEE_COVERS.map((c) => (
                      <ToggleGroupItem key={c.id} value={c.id} className="px-2.5 text-xs">
                        {c.label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </Field>
              </FieldSet>
            )}
            {/* Open houses are for selling (Pro); kept as they are without. */}
            {seller && (
              <OpenHouseFields
                slots={openHouses}
                errors={slotErrors}
                onChange={(next) => {
                  setOpenHouses(next);
                  setSlotErrors([]);
                }}
              />
            )}
          </FieldGroup>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Spinner data-icon="inline-start" />}
              Save details
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Upcoming open houses: a date and a time window each, up to four. They show
 * in the home's details and on its share link, with "add to calendar".
 */
function OpenHouseFields({
  slots,
  errors,
  onChange,
}: {
  slots: OpenHouse[];
  errors: (string | null)[];
  onChange: (slots: OpenHouse[]) => void;
}) {
  const labelId = useId();
  const update = (i: number, patch: Partial<OpenHouse>) =>
    onChange(slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <FieldSet aria-labelledby={labelId} className="gap-3">
      <FieldLegend variant="label" className="mb-0 flex w-full items-center gap-2">
        <span id={labelId}>Open houses</span>
        {slots.length < MAX_OPEN_HOUSES && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="-my-1 text-foreground/70"
            onClick={() =>
              onChange([...slots, { date: "", start: "14:00", end: "16:00" }])
            }
          >
            <CalendarPlusIcon data-icon="inline-start" aria-hidden />
            Add open house
          </Button>
        )}
      </FieldLegend>
      {slots.map((slot, i) => (
        <div key={i} className="grid gap-1.5">
          <div className="flex items-center gap-2">
            <DatePicker
              aria-label={`Open house ${i + 1} date`}
              fromToday
              value={slot.date}
              onChange={(date) => update(i, { date })}
              invalid={Boolean(errors[i]) && !slot.date}
              className="min-w-0 flex-[1.4]"
            />
            <Input
              type="time"
              aria-label={`Open house ${i + 1} start`}
              step={900}
              value={slot.start}
              onChange={(e) => update(i, { start: e.target.value })}
              className="min-w-0 flex-1"
            />
            <span className="text-xs text-foreground/55">to</span>
            <Input
              type="time"
              aria-label={`Open house ${i + 1} end`}
              step={900}
              value={slot.end}
              onChange={(e) => update(i, { end: e.target.value })}
              className="min-w-0 flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove open house ${i + 1}`}
              onClick={() => onChange(slots.filter((_, j) => j !== i))}
            >
              <Trash2Icon aria-hidden />
            </Button>
          </div>
          {errors[i] && (
            <FieldError className="text-destructive-foreground">
              {errors[i]}
            </FieldError>
          )}
        </div>
      ))}
    </FieldSet>
  );
}
