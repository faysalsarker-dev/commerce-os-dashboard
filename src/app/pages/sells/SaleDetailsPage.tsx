import { ArrowLeft, Printer } from "lucide-react"
import { Link, useParams } from "react-router"
import { SaleDetailsView } from "@/components/modules/sell"
import { Button } from "@/components/ui/button"
import { PageContainer, PageHeader } from "@/components/shared/common"

export default function SaleDetailsPage() {
  const { invoiceNo } = useParams<{ invoiceNo: string }>()


  return (
    <PageContainer className="mx-auto max-w-7xl">
      <PageHeader
        title="Sale details"
        description={
          invoiceNo ? `Invoice ${invoiceNo}` : "Review sale information."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {invoiceNo ? (
              <Button
                variant="outline"
                type="button"
                onClick={() => window.print()}
              >
                <Printer />
                Print invoice
              </Button>
            ) : null}
            <Link to="/app/sell">
              <Button variant="outline">
                <ArrowLeft />
                Back to sales
              </Button>
            </Link>
          </div>
        }
      />
      {invoiceNo ? (
        <SaleDetailsView invoiceNo={invoiceNo} />
      ) : (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          The sale invoice number is missing from this URL.
        </div>
      )}
    </PageContainer>
  )
}
