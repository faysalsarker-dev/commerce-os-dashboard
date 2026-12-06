import { useCallback, useMemo, useState } from "react"
import { CalendarPlus, CheckCircle2, CircleX, Megaphone, Plus } from "lucide-react"
import { Button } from "@/components/ui"
import { DataTable } from "@/components/modules/table"
import { CampaignDialog } from "@/components/modules/campaign"
import { getDefaultValues } from "@/components/modules/filter"
import {
  FilterBar,
  PageContainer,
  PageHeader,
} from "@/components/shared/common"
import { Can } from "@/components/shared/permissions/Can"
import { useFilter } from "@/hooks/useFilter"
import {
  useDeleteCampaignMutation,
  useGetCampaignsQuery,
  useGetCampaignSummaryQuery,
  useUpdateCampaignMutation,
} from "@/redux/hooks"
import type {
  Campaign,
  CampaignFilters,
} from "@/types/data-types/campaign.types"
import { getErrorMessage, handleAsyncMutation } from "@/utils/asyncHandler"
import {
  CAMPAIGN_FILTER_CONFIG,
  CAMPAIGN_PAGE_CONFIG,
  createCampaignTableColumns,
} from "./campaign.config"
import StatCardSection from "@/components/shared/common/StatCardSection"

export default function CampaignPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null)

  const filter = useFilter({
    defaultValues: getDefaultValues(CAMPAIGN_FILTER_CONFIG),
    debounceMs: { searchTerm: 300 },
    syncToUrl: true,
  })

  const queryParams = useMemo<CampaignFilters>(() => {
    const params = filter.queryParams
    const active = params.isActive
    const ended = params.isCampEnd
    return {
      page: params.page,
      limit: params.limit,
      searchTerm: params.searchTerm,
      platform: params.platform || undefined,
      isActive:
        active === "true" ? true : active === "false" ? false : undefined,
      isCampEnd:
        ended === "true" ? true : ended === "false" ? false : undefined,
    }
  }, [filter.queryParams])

  const { data: response, isLoading } = useGetCampaignsQuery(queryParams)
  const {
    data: summaryResponse,
    isLoading: isSummaryLoading,
    error: summaryError,
  } = useGetCampaignSummaryQuery()
  const [deleteCampaign] = useDeleteCampaignMutation()
  const [updateCampaign] = useUpdateCampaignMutation()

  const openCreateDialog = () => {
    setEditingCampaign(null)
    setDialogOpen(true)
  }

  const handleDelete = useCallback(
    (campaign: Campaign) =>
      handleAsyncMutation(() => deleteCampaign(campaign.id).unwrap(), {
        successMessage: `Campaign "${campaign.name}" deleted`,
        errorMessage: "Unable to delete campaign",
        errorDescription:
          "Campaigns linked to sales or expenses cannot be deleted. Deactivate the campaign instead.",
      }),
    [deleteCampaign]
  )

  const handleEdit = useCallback((campaign: Campaign) => {
    setEditingCampaign(campaign)
    setDialogOpen(true)
  }, [])

  const handleEndCampaign = useCallback(
    (campaign: Campaign) =>
      handleAsyncMutation(
        () =>
          updateCampaign({
            id: campaign.id,
            data: { isCampEnd: true, isActive: false },
          }).unwrap(),
        {
          successMessage: `Campaign "${campaign.name}" ended`,
          errorMessage: "Unable to end campaign",
        }
      ),
    [updateCampaign]
  )

  const handleDeactivateCampaign = useCallback(
    (campaign: Campaign) =>
      handleAsyncMutation(
        () =>
          updateCampaign({
            id: campaign.id,
            data: { isActive: false },
          }).unwrap(),
        {
          successMessage: `Campaign "${campaign.name}" deactivated`,
          errorMessage: "Unable to deactivate campaign",
        }
      ),
    [updateCampaign]
  )

  const columns = useMemo(
    () =>
      createCampaignTableColumns({
        onEdit: handleEdit,
        onDelete: handleDelete,
        onEnd: handleEndCampaign,
        onDeactivate: handleDeactivateCampaign,
      }),
    [handleDeactivateCampaign, handleDelete, handleEdit, handleEndCampaign]
  )

  const handleDialogOpenChange = (open: boolean) => {
    setDialogOpen(open)
    if (!open) setEditingCampaign(null)
  }

  const campaigns = response?.data ?? []
  const summary = summaryResponse?.summary
  const summaryValue = (value?: number) =>
    isSummaryLoading ? "..." : value?.toLocaleString() ?? "—"

  return (
    <PageContainer>
      <PageHeader
        title={CAMPAIGN_PAGE_CONFIG.title}
        description={CAMPAIGN_PAGE_CONFIG.description}
        noAction
        actions={
          <Can I="create" a="campaign">
            <Button
              onClick={openCreateDialog}
              className="h-10 gap-2 rounded-xl"
            >
              <Plus className="size-4" />
              Create campaign
            </Button>
          </Can>
        }
      />

      {Boolean(summaryError) && (
        <p role="alert" className="text-sm text-destructive">
          Campaign summary could not be loaded:{" "}
          {getErrorMessage(summaryError, "Please refresh the page and try again.")}
        </p>
      )}
      <StatCardSection
        className="xl:grid-cols-4"
        stats={[
          {
            title: "Campaigns",
            value: summaryValue(summary?.total),
            description: "All campaigns",
            icon: Megaphone,
            color: "blue",
          },
          {
            title: "Active",
            value: summaryValue(summary?.active),
            description: "Currently active campaigns",
            icon: CheckCircle2,
            color: "green",
          },
          {
            title: "Ended",
            value: summaryValue(summary?.ended),
            description: "Marked as ended",
            icon: CircleX,
            color: "yellow",
          },
          {
            title: "This Month",
            value: summaryValue(summary?.createdThisMonth.current),
            description: "Compared with the same period last month",
            change: summary?.createdThisMonth.changePercentage ?? undefined,
            icon: CalendarPlus,
            color: "blue",
          },
        ]}
      />

      <FilterBar filter={filter} filters={CAMPAIGN_FILTER_CONFIG} />

      <CampaignDialog
        campaign={editingCampaign}
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
        trigger={null}
      />

      <DataTable
        columns={columns}
        data={campaigns}
        isLoading={isLoading}
        pagination={filter.tableState}
        onPaginationChange={filter.onTableStateChange}
        meta={response?.meta}
      />
    </PageContainer>
  )
}
